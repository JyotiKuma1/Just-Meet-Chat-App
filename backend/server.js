const express = require("express");
const http = require("http");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const connectDB = require("./db/connect");
const setupWebSocket = require("./websocket/websocket");
const authRoutes = require("./routes/auth");
const channelRoutes = require("./routes/channels");
const Channel = require("./models/Channel");
const { generateUniqueJoinKey } = require("./utils/channelKey");

dotenv.config();

const ensureChannelsReady = async () => {
  try {
    // Backfill unique join keys for any legacy channels created before joinKey existed
    const missingKeyChannels = await Channel.find({
      $or: [{ joinKey: { $exists: false } }, { joinKey: null }, { joinKey: "" }],
    });

    for (const ch of missingKeyChannels) {
      ch.joinKey = await generateUniqueJoinKey();
      await ch.save();
    }

    const count = await Channel.countDocuments();
    if (count === 0) {
      const joinKey = await generateUniqueJoinKey();
      await Channel.create({
        name: "general",
        slug: "general",
        joinKey,
        description: "General discussion channel for everyone",
        isPersonal: false,
        createdByName: "System",
      });
      console.log("Seeded default #general channel");
    }
  } catch (err) {
    console.error("Failed to initialize channels:", err.message);
  }
};

// Connect to MongoDB
connectDB().then(ensureChannelsReady);

const app = express();
app.use(express.json());

// Create HTTP server instance (required for WebSocket integration)
const server = http.createServer(app);

// Basic health check routes
app.get("/", (req, res) => {
  res.send("Just Meet chat server is running...");
});

app.get("/health", (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? "ok" : "starting",
    db: dbReady ? "connected" : "disconnected",
  });
});

// REST API routes
app.use("/api/auth", authRoutes);
app.use("/api/channels", channelRoutes);

// Initialize WebSocket server
const getChannelOnlineCounts = setupWebSocket(server);
app.locals.getChannelOnlineCounts = getChannelOnlineCounts;

// Start listening on defined port
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

const shutdown = () => {
  server.close(() => {
    mongoose.connection.close(false).then(() => process.exit(0));
  });
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
