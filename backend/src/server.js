const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

// Validate required startup environment
const validateStartupEnvironment = () => {
  if (!process.env.NODE_ENV || !process.env.NODE_ENV.trim()) {
    throw new Error("FATAL: NODE_ENV is not set. It must be explicitly set to 'production', 'development', or 'test'.");
  }

  const validEnvs = ["production", "development", "test"];
  if (!validEnvs.includes(process.env.NODE_ENV.trim())) {
    throw new Error(`FATAL: Invalid NODE_ENV: '${process.env.NODE_ENV}'. Must be one of: ${validEnvs.join(", ")}`);
  }

  const portVal = parseInt(process.env.PORT || "5000", 10);
  if (isNaN(portVal) || portVal <= 0 || portVal > 65535) {
    throw new Error(`FATAL: PORT must be a valid port number between 1 and 65535. Received: '${process.env.PORT}'`);
  }

  if (process.env.NODE_ENV === "production") {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 32) {
      throw new Error("FATAL: JWT_SECRET must be set to a secure string of at least 32 characters in production.");
    }
    if (process.env.FILE_TOKEN_SECRET && process.env.FILE_TOKEN_SECRET.trim().length < 32) {
      throw new Error("FATAL: FILE_TOKEN_SECRET must be at least 32 characters when set.");
    }
    if (!process.env.MONGODB_URI || process.env.MONGODB_URI.trim() === "") {
      throw new Error("FATAL: MONGODB_URI must be explicitly set in production.");
    }
    if (!process.env.APP_URL || !process.env.APP_URL.startsWith("https://")) {
      throw new Error("FATAL: APP_URL must be set to the https:// frontend URL in production (used for CORS and email links).");
    }
    const { validateEmailConfig } = require("./config/mail");
    if (!validateEmailConfig()) {
      throw new Error("FATAL: SMTP settings are missing or invalid. Email OTPs and 2FA cannot work without them.");
    }
  }
};

validateStartupEnvironment();

const http = require("http");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const app = require("./app");
const { initSocketServer, closeSocketServer } = require("./socket");

const PORT = parseInt(process.env.PORT || "5000", 10);

const httpServer = http.createServer(app);
// Keep slow clients from holding sockets open forever
httpServer.headersTimeout = 65000;
httpServer.requestTimeout = 120000;
const server = httpServer;

const start = async () => {
  // Connect to the database before accepting traffic
  await connectDB();
  initSocketServer(httpServer);
  httpServer.listen(PORT, () => {
    console.log(`MISC Backend Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  });
};

httpServer.on("error", (error) => {
  console.error("Server Startup Error:", error.message);
  process.exit(1);
});

start();

// Graceful Shutdown Implementation
let isShuttingDown = false;

const gracefulShutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`\nReceived ${signal}. Starting graceful shutdown...`);

  // Force shutdown after 10s timeout to prevent hanging process
  const forceExitTimeout = setTimeout(() => {
    console.error("Graceful shutdown timeout exceeded (10s). Forcing process exit.");
    process.exit(1);
  }, 10000);
  forceExitTimeout.unref();

  try {
    // 1. Close Socket.IO connections
    console.log("Closing Socket.IO connections...");
    await closeSocketServer();

    // 2. Stop accepting new HTTP requests and finish in-flight requests
    console.log("Closing HTTP server...");
    await new Promise((resolve) => server.close(resolve));

    // 3. Close MongoDB database connections
    console.log("Closing MongoDB connection...");
    await mongoose.connection.close(false);

    console.log("Graceful shutdown complete. Exiting cleanly.");
    process.exit(0);
  } catch (err) {
    console.error("Error during graceful shutdown:", err);
    process.exit(1);
  }
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// Unhandled Rejections and Exceptions
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
  gracefulShutdown("unhandledRejection");
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception thrown:", error);
  gracefulShutdown("uncaughtException");
});

module.exports = server;
