const express = require("express");
const User = require("../models/User");
const { signUserToken } = require("../utils/jwt");
const { hashPassword, verifyPassword } = require("../utils/password");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const serializeUser = (user) => ({
  id: user._id.toString(),
  email: user.email,
  name: user.name || "",
  displayName: user.displayName || "",
  profileCompleted: Boolean(user.profileCompleted),
  avatar: user.avatar || "",
});

// Register a new account with email and password, returning a signed JWT
router.post("/register", async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ error: "Please enter a valid email address" });
  }
  if (password.length < 6 || password.length > 128) {
    return res.status(400).json({ error: "Password must be between 6 and 128 characters" });
  }

  try {
    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return res.status(409).json({
        error: "An account with this email already exists. Please sign in.",
      });
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create({
      email,
      passwordHash,
      name: "",
      displayName: "",
      profileCompleted: false,
    });

    const token = signUserToken(user);
    return res.status(201).json({ token, user: serializeUser(user) });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        error: "An account with this email already exists. Please sign in.",
      });
    }
    console.error("Registration error:", err.message);
    return res.status(500).json({ error: "Failed to create account" });
  }
});

// Sign in with email and password, returning a signed JWT
router.post("/login", async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    const user = await User.findOne({ email });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = signUserToken(user);
    return res.json({ token, user: serializeUser(user) });
  } catch (err) {
    console.error("Login error:", err.message);
    return res.status(500).json({ error: "Failed to sign in" });
  }
});

// Save user profile details (Name, Display Name) and issue a refreshed JWT
router.put("/profile", requireAuth, async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const displayName =
    typeof req.body?.displayName === "string" ? req.body.displayName.trim() : "";

  if (name.length < 2 || name.length > 60) {
    return res.status(400).json({ error: "Full name must be between 2 and 60 characters" });
  }
  if (displayName.length < 2 || displayName.length > 30) {
    return res.status(400).json({ error: "Display name must be between 2 and 30 characters" });
  }

  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(401).json({ error: "User account no longer exists" });
    }

    user.name = name;
    user.displayName = displayName;
    user.profileCompleted = true;
    await user.save();

    const token = signUserToken(user);
    return res.json({ token, user: serializeUser(user) });
  } catch (err) {
    console.error("Failed to update user profile:", err.message);
    return res.status(500).json({ error: "Failed to save user details" });
  }
});

// Return current authenticated user
router.get("/me", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(401).json({ error: "User account no longer exists" });
    }
    return res.json({ user: serializeUser(user) });
  } catch (err) {
    console.error("Failed to load current user:", err.message);
    return res.status(500).json({ error: "Failed to verify session" });
  }
});

module.exports = router;
