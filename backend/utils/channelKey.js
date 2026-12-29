const crypto = require("crypto");
const Channel = require("../models/Channel");

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const randomBlock = (length) => {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
};

const generateJoinKey = () => `CH-${randomBlock(4)}-${randomBlock(4)}`;

const generateUniqueJoinKey = async () => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = generateJoinKey();
    const exists = await Channel.exists({ joinKey: candidate });
    if (!exists) {
      return candidate;
    }
  }
  throw new Error("Failed to allocate unique channel key");
};

module.exports = { generateUniqueJoinKey };
