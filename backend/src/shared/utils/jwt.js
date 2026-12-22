const jwt = require("jsonwebtoken");

const ALGORITHM = "HS256";
const SESSION_TTL = process.env.JWT_EXPIRES_IN || "1d";

const readSecret = (envName, fallbackName) => {
  const secret = (process.env[envName] || (fallbackName ? process.env[fallbackName] : "") || "").trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(`FATAL: ${envName} is not configured on the production server.`);
    }
    return `dev_${envName.toLowerCase()}_insecure_local_only`;
  }
  if (process.env.NODE_ENV === "production" && secret.length < 32) {
    throw new Error(`FATAL: ${envName} must be at least 32 characters in production.`);
  }
  return secret;
};

const getJwtSecret = () => readSecret("JWT_SECRET");
// File links use their own secret when FILE_TOKEN_SECRET is set, so a leaked file link can never act as a session.
const getFileSecret = () => readSecret("FILE_TOKEN_SECRET", "JWT_SECRET");

const generateToken = (payload, expiresIn = SESSION_TTL) =>
  jwt.sign(payload, getJwtSecret(), { expiresIn, algorithm: ALGORITHM });

/**
 * Session token for a user. `tv` (token version) lets the server revoke every
 * outstanding token by incrementing user.tokenVersion (password change, logout-all).
 */
const generateSessionToken = (user) =>
  generateToken({ userId: user._id.toString(), role: user.role, tv: user.tokenVersion || 0 });

const verifyToken = (token) => jwt.verify(token, getJwtSecret(), { algorithms: [ALGORITHM] });

const generateFileAccessToken = (filename, expiresIn = "1h") =>
  jwt.sign({ file: filename, purpose: "FILE_ACCESS" }, getFileSecret(), { expiresIn, algorithm: ALGORITHM });

const verifyFileAccessToken = (token) => jwt.verify(token, getFileSecret(), { algorithms: [ALGORITHM] });

module.exports = {
  generateToken,
  generateSessionToken,
  verifyToken,
  generateFileAccessToken,
  verifyFileAccessToken,
};
