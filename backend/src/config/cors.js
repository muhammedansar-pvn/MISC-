const cors = require("cors");

const DEV_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:3001", "http://127.0.0.1:3001"];

/**
 * Allowed browser origins.
 * Production: APP_URL plus any extra origins in CORS_ORIGINS (comma separated).
 * Development/test: the same list plus localhost dev servers.
 */
const getAllowedOrigins = () => {
  const configured = [process.env.APP_URL, ...(process.env.CORS_ORIGINS || "").split(",")]
    .map((o) => (o || "").trim().replace(/\/+$/, ""))
    .filter(Boolean);
  const origins = process.env.NODE_ENV === "production" ? configured : [...configured, ...DEV_ORIGINS];
  return Array.from(new Set(origins));
};

/** Shared origin check for Express and Socket.IO. Requests without an Origin header (curl, server-to-server) are allowed. */
const isOriginAllowed = (origin) => !origin || getAllowedOrigins().includes(origin.replace(/\/+$/, ""));

const corsOptions = {
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) return callback(null, true);
    const error = new Error("CORS policy violation: Origin not allowed");
    error.statusCode = 403;
    return callback(error);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  maxAge: 600,
};

module.exports = cors(corsOptions);
module.exports.getAllowedOrigins = getAllowedOrigins;
module.exports.isOriginAllowed = isOriginAllowed;
