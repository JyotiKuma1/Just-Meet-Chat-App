const express = require("express");
const mongoose = require("mongoose");
const Channel = require("../models/Channel");
const { requireAuth } = require("../middleware/auth");
const { generateUniqueJoinKey } = require("../utils/channelKey");

const router = express.Router();
router.use(requireAuth);

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildSlug = (name) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

const serializeChannel = (channel, userId, onlineCounts) => {
  const memberIds = Array.isArray(channel.members)
    ? channel.members.map((m) => m.toString())
    : [];
  const isMember =
    memberIds.includes(userId) ||
    (channel.createdBy && channel.createdBy.toString() === userId);

  return {
    id: channel._id.toString(),
    name: channel.name,
    slug: channel.slug,
    description: channel.description || "",
    isPersonal: channel.isPersonal !== false,
    createdByName: channel.createdByName || "System",
    memberCount: memberIds.length,
    isMember,
    // Only reveal the join key to members/creators of the channel
    joinKey: isMember ? channel.joinKey || null : null,
    lastMessageAt: channel.lastMessageAt,
    createdAt: channel.createdAt,
    onlineCount: onlineCounts ? onlineCounts.get(channel._id.toString()) || 0 : 0,
  };
};

// Search existing channels or list joined/personal channels (?scope=mine)
router.get("/", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const scope = req.query.scope === "mine" ? "mine" : "all";

  try {
    const filter = {};
    if (scope === "mine") {
      filter.members = req.user.userId;
    }
    if (q) {
      const regex = new RegExp(escapeRegex(q), "i");
      filter.$or = [{ name: regex }, { slug: regex }, { description: regex }];
    }

    const channels = await Channel.find(filter)
      .sort({ lastMessageAt: -1, createdAt: -1 })
      .limit(50)
      .lean();

    const onlineCounts = req.app.locals.getChannelOnlineCounts?.();
    return res.json({
      channels: channels.map((ch) => serializeChannel(ch, req.user.userId, onlineCounts)),
    });
  } catch (err) {
    console.error("Failed to load channels:", err.message);
    return res.status(500).json({ error: "Failed to load channels" });
  }
});

// Create a personal channel with an automatically allotted unique join key
router.post("/", async (req, res) => {
  const rawName = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const description =
    typeof req.body?.description === "string" ? req.body.description.trim().slice(0, 200) : "";

  if (rawName.length < 2 || rawName.length > 50) {
    return res.status(400).json({ error: "Channel name must be between 2 and 50 characters" });
  }

  const slug = buildSlug(rawName);
  if (!slug || slug.length < 2) {
    return res.status(400).json({
      error: "Channel name must include at least 2 letters or numbers",
    });
  }

  try {
    const existing = await Channel.findOne({ slug }).lean();
    if (existing) {
      return res.status(409).json({
        error: `Channel "#${existing.name}" already exists`,
      });
    }

    const joinKey = await generateUniqueJoinKey();
    const channel = await Channel.create({
      name: rawName,
      slug,
      joinKey,
      description,
      isPersonal: true,
      createdBy: req.user.userId,
      createdByName: req.user.displayName || req.user.name,
      members: [req.user.userId],
    });

    const onlineCounts = req.app.locals.getChannelOnlineCounts?.();
    return res.status(201).json({
      channel: serializeChannel(channel.toObject(), req.user.userId, onlineCounts),
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "A channel with that name already exists" });
    }
    console.error("Failed to create channel:", err.message);
    return res.status(500).json({ error: "Failed to create channel" });
  }
});

// Join an existing channel using its unique channel key
router.post("/join", async (req, res) => {
  const rawKey = typeof req.body?.joinKey === "string" ? req.body.joinKey.trim().toUpperCase() : "";
  if (!rawKey) {
    return res.status(400).json({ error: "Please enter a channel key" });
  }

  try {
    const channel = await Channel.findOneAndUpdate(
      { joinKey: rawKey },
      { $addToSet: { members: req.user.userId } },
      { new: true }
    ).lean();

    if (!channel) {
      return res.status(404).json({
        error: "Invalid channel key. No channel matches that key.",
      });
    }

    const onlineCounts = req.app.locals.getChannelOnlineCounts?.();
    return res.json({
      channel: serializeChannel(channel, req.user.userId, onlineCounts),
    });
  } catch (err) {
    console.error("Failed to join channel by key:", err.message);
    return res.status(500).json({ error: "Failed to join channel" });
  }
});

// Fetch single channel details
router.get("/:channelId", async (req, res) => {
  const { channelId } = req.params;
  if (!mongoose.isValidObjectId(channelId)) {
    return res.status(400).json({ error: "Invalid channel ID" });
  }

  try {
    const channel = await Channel.findById(channelId).lean();
    if (!channel) {
      return res.status(404).json({ error: "Channel not found" });
    }
    const onlineCounts = req.app.locals.getChannelOnlineCounts?.();
    return res.json({
      channel: serializeChannel(channel, req.user.userId, onlineCounts),
    });
  } catch (err) {
    console.error("Failed to fetch channel:", err.message);
    return res.status(500).json({ error: "Failed to fetch channel" });
  }
});

module.exports = router;
