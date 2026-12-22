const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const express = require("express");
const helmet = require("helmet");
const corsMiddleware = require("./config/cors");
const apiRoutes = require("./routes/index");
const mongoSanitize = require("express-mongo-sanitize");
const { notFoundHandler, globalErrorHandler } = require("./middleware/error.middleware");
const { globalApiLimiter } = require("./middleware/rate-limit.middleware");
const { servePrivateUploads } = require("./middleware/private-upload.middleware");
const { sanitizeServerErrors } = require("./middleware/response-sanitizer.middleware");

const app = express();

// Behind one reverse proxy (Render, Nginx, ALB): trust exactly one hop for client IPs
app.set("trust proxy", 1);
app.disable("x-powered-by");

// Security HTTP headers
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

// CORS
app.use(corsMiddleware);
app.options("*", corsMiddleware);

// Body parsing: JSON only, small payloads (files are uploaded as multipart through multer)
app.use(express.json({ limit: process.env.JSON_BODY_LIMIT || "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));

// Strip MongoDB operators ($, .) from user input to prevent NoSQL injection
app.use(mongoSanitize());

// Public uploads (logos, CMS public downloads)
app.use(
  "/uploads/public",
  express.static(path.resolve(__dirname, "../uploads/public"), {
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  })
);

// Private uploads require a signed file-access token
app.use("/uploads", servePrivateUploads);

// Liveness probe for hosting platforms (no /api prefix)
app.get("/health", (req, res) => res.status(200).json({ success: true, status: "UP" }));

// API (rate limited once per request)
app.use("/api", globalApiLimiter, sanitizeServerErrors, apiRoutes);

app.use(notFoundHandler);
app.use(globalErrorHandler);

module.exports = app;
