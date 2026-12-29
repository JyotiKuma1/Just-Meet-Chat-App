const WebSocket = require("ws");
const mongoose = require("mongoose");
const Message = require("../models/Message");
const Channel = require("../models/Channel");
const { verifyUserToken } = require("../utils/jwt");

module.exports = (server) => {
  const wss = new WebSocket.Server({ server });
  const channelRooms = new Map();

  const sendJson = (ws, payload) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  const broadcastToChannel = (channelId, payload) => {
    const room = channelRooms.get(channelId);
    if (!room) return;
    const data = JSON.stringify(payload);
    room.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    });
  };

  const leaveCurrentRoom = (ws) => {
    const prevChannelId = ws.currentChannelId;
    if (!prevChannelId) return;

    const room = channelRooms.get(prevChannelId);
    if (room) {
      room.delete(ws);
      if (room.size === 0) {
        channelRooms.delete(prevChannelId);
      } else {
        broadcastToChannel(prevChannelId, {
          type: "presence",
          channelId: prevChannelId,
          onlineCount: room.size,
        });
      }
    }
    ws.currentChannelId = null;
  };

  wss.on("connection", (ws, req) => {
    let decoded;
    try {
      const requestUrl = new URL(req.url || "/", "http://localhost");
      const token = requestUrl.searchParams.get("token") || "";
      decoded = verifyUserToken(token);
    } catch {
      sendJson(ws, { type: "error", error: "Authentication required" });
      ws.close(4001, "Unauthorized");
      return;
    }

    ws.user = {
      id: decoded.userId,
      name: decoded.name,
      displayName: decoded.displayName || decoded.name,
      email: decoded.email,
      avatar: decoded.avatar || "",
    };
    ws.currentChannelId = null;
    console.log(`WebSocket connected: ${ws.user.email}`);

    ws.on("message", async (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw);
      } catch {
        return sendJson(ws, { type: "error", error: "Invalid JSON message format" });
      }

      if (msg.type === "joinChannel") {
        const channelId = typeof msg.channelId === "string" ? msg.channelId.trim() : "";
        if (!mongoose.isValidObjectId(channelId)) {
          return sendJson(ws, { type: "error", error: "Invalid channel ID" });
        }

        try {
          const channel = await Channel.findById(channelId).lean();
          if (!channel) {
            return sendJson(ws, { type: "error", error: "Channel not found" });
          }

          const isMember =
            (Array.isArray(channel.members) &&
              channel.members.some((m) => m.toString() === ws.user.id)) ||
            (channel.createdBy && channel.createdBy.toString() === ws.user.id);

          if (!isMember) {
            return sendJson(ws, {
              type: "error",
              error: "You must join this channel with its unique key first",
            });
          }

          leaveCurrentRoom(ws);

          if (!channelRooms.has(channelId)) {
            channelRooms.set(channelId, new Set());
          }
          channelRooms.get(channelId).add(ws);
          ws.currentChannelId = channelId;

          const history = await Message.find({ channel: channelId })
            .sort({ timestamp: -1 })
            .limit(50)
            .lean();

          sendJson(ws, {
            type: "chatHistory",
            channelId,
            messages: history.reverse(),
          });

          broadcastToChannel(channelId, {
            type: "presence",
            channelId,
            onlineCount: channelRooms.get(channelId).size,
          });
        } catch (err) {
          console.error("Failed to join channel:", err.message);
          sendJson(ws, { type: "error", error: "Failed to join channel" });
        }
        return;
      }

      if (msg.type === "message") {
        const channelId = ws.currentChannelId;
        if (!channelId || (msg.channelId && msg.channelId !== channelId)) {
          return sendJson(ws, {
            type: "error",
            error: "Please join the channel before sending messages",
          });
        }

        const text = typeof msg.message === "string" ? msg.message.trim().slice(0, 2000) : "";
        if (!text) return;

        try {
          const saved = await new Message({
            channel: channelId,
            sender: ws.user.id,
            username: ws.user.displayName || ws.user.name,
            senderEmail: ws.user.email,
            senderAvatar: ws.user.avatar,
            message: text,
          }).save();

          await Channel.updateOne(
            { _id: channelId },
            { $set: { lastMessageAt: saved.timestamp } }
          );

          broadcastToChannel(channelId, {
            type: "message",
            channelId,
            message: {
              _id: saved._id,
              channel: saved.channel,
              sender: saved.sender,
              username: saved.username,
              senderEmail: saved.senderEmail,
              senderAvatar: saved.senderAvatar,
              message: saved.message,
              timestamp: saved.timestamp,
            },
          });
        } catch (err) {
          console.error("Failed to save message:", err.message);
          sendJson(ws, { type: "error", error: "Failed to deliver message" });
        }
      }
    });

    ws.on("close", () => {
      console.log(`WebSocket disconnected: ${ws.user?.email || "unknown"}`);
      leaveCurrentRoom(ws);
    });
  });

  return () => {
    const counts = new Map();
    channelRooms.forEach((clients, channelId) => {
      counts.set(channelId, clients.size);
    });
    return counts;
  };
};
