const jwt = require("jsonwebtoken");

const DEV_FALLBACK_SECRET = "dev-only-insecure-jwt-secret-change-in-env";

const getJwtSecret = () => process.env.JWT_SECRET || DEV_FALLBACK_SECRET;

const signUserToken = (user) =>
  jwt.sign(
    {
      userId: user._id.toString(),
      email: user.email,
      name: user.name || "",
      displayName: user.displayName || "",
      profileCompleted: Boolean(user.profileCompleted),
      avatar: user.avatar || "",
    },
    getJwtSecret(),
    { expiresIn: "7d" }
  );

const verifyUserToken = (token) => jwt.verify(token, getJwtSecret());

module.exports = { signUserToken, verifyUserToken };
