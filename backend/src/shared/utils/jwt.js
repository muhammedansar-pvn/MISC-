const jwt = require("jsonwebtoken");

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("FATAL: JWT_SECRET is not configured on the production server.");
    }
    return "dev_jwt_secret_insecure_local_only";
  }
  if (process.env.NODE_ENV === "production" && secret.trim().length < 32) {
    throw new Error("FATAL: JWT_SECRET must be set to a secure string of at least 32 characters in production.");
  }
  return secret.trim();
};

const generateToken = (payload, expiresIn = "1d") => {
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
};

const verifyToken = (token) => {
  return jwt.verify(token, getJwtSecret());
};

const generateFileAccessToken = (filename, expiresIn = "1h") => {
  return jwt.sign({ file: filename, purpose: "FILE_ACCESS" }, getJwtSecret(), { expiresIn });
};

const verifyFileAccessToken = (token) => {
  return jwt.verify(token, getJwtSecret());
};

module.exports = {
  generateToken,
  verifyToken,
  generateFileAccessToken,
  verifyFileAccessToken,
};
