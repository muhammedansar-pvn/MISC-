const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const express = require("express");
const helmet = require("helmet");
const corsMiddleware = require("./config/cors");
const apiRoutes = require("./routes/index");
const mongoSanitize = require("express-mongo-sanitize");
const { validateEmailConfig } = require("./config/mail");
const { notFoundHandler, globalErrorHandler } = require("./middleware/error.middleware");
const { globalApiLimiter } = require("./middleware/rate-limit.middleware");
const { servePrivateUploads } = require("./middleware/private-upload.middleware");

const app = express();

// Trust reverse proxy (e.g., Nginx, Render, Vercel, AWS ALB) for accurate client IP identification
app.set("trust proxy", 1);

// Security HTTP Headers
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

// Global Middleware
app.use(corsMiddleware);
app.options("*", corsMiddleware);
app.use(
  express.json({
    limit: "25mb",
    verify: (req, res, buf) => {
      req.rawBody = buf ? buf.toString() : "";
    },
  })
);

// Prevent NoSQL Injection attacks by stripping MongoDB operators ($ and .) from inputs
app.use(mongoSanitize());

// Public Uploads Serving (unauthenticated assets like logos, CMS public downloads)
app.use("/uploads/public", express.static(path.resolve(__dirname, "../uploads/public"), {
  setHeaders: (res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  },
}));

// Protected Private File Storage Serving (requires authentication or signed URL)
app.use("/uploads", servePrivateUploads);

// Initialize & Validate Email Config
validateEmailConfig();

// Global API Rate Limiter
app.use("/api", globalApiLimiter);
app.use(globalApiLimiter);

// Mount Central API Router under canonical /api prefix
app.use("/api", apiRoutes);

// Direct root-level mount compatibility (handles clients configured without /api, e.g. /auth/*, /admin/*)
app.use(apiRoutes);

// Catch-all 404 for unknown endpoints
app.use(notFoundHandler);

// Global Error Handling Middleware
app.use(globalErrorHandler);

module.exports = app;
