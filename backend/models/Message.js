const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  channel: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Channel",
    required: true,
    index: true,
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  username: {
    type: String,
    required: true,
  },
  senderEmail: {
    type: String,
    default: "",
  },
  senderAvatar: {
    type: String,
    default: "",
  },
  message: {
    type: String,
    required: true,
    trim: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

messageSchema.index({ channel: 1, timestamp: -1 });

module.exports = mongoose.model("Message", messageSchema);
