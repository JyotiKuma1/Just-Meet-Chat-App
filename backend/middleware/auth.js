const { verifyUserToken } = require("../utils/jwt");

const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    req.user = verifyUserToken(token);
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session token" });
  }
};

module.exports = { requireAuth };
