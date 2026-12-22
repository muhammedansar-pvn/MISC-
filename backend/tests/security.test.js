const { test, afterEach } = require("node:test");
const assert = require("node:assert/strict");

const ORIGINAL_ENV = { ...process.env };
afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

test("CORS: production allows only APP_URL and CORS_ORIGINS", () => {
  process.env.NODE_ENV = "production";
  process.env.APP_URL = "https://portal.example.com/";
  process.env.CORS_ORIGINS = "https://staging.example.com";
  const { isOriginAllowed } = require("../src/config/cors");
  assert.equal(isOriginAllowed("https://portal.example.com"), true);
  assert.equal(isOriginAllowed("https://staging.example.com"), true);
  assert.equal(isOriginAllowed("http://localhost:3000"), false);
  assert.equal(isOriginAllowed("https://evil.example.com"), false);
  assert.equal(isOriginAllowed(undefined), true);
});

test("CORS: development adds localhost but still blocks unknown origins", () => {
  process.env.NODE_ENV = "development";
  process.env.APP_URL = "";
  const { isOriginAllowed } = require("../src/config/cors");
  assert.equal(isOriginAllowed("http://localhost:3000"), true);
  assert.equal(isOriginAllowed("https://evil.example.com"), false);
});

test("JWT: session tokens carry a token version and file tokens cannot act as sessions", () => {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "a".repeat(40);
  process.env.FILE_TOKEN_SECRET = "b".repeat(40);
  const jwtUtils = require("../src/shared/utils/jwt");
  const token = jwtUtils.generateSessionToken({ _id: "507f1f77bcf86cd799439011", role: "STUDENT", tokenVersion: 3 });
  const decoded = jwtUtils.verifyToken(token);
  assert.equal(decoded.tv, 3);
  assert.equal(decoded.role, "STUDENT");

  const fileToken = jwtUtils.generateFileAccessToken("photo.png");
  assert.throws(() => jwtUtils.verifyToken(fileToken));
  assert.equal(jwtUtils.verifyFileAccessToken(fileToken).file, "photo.png");
});

test("JWT: production refuses short secrets", () => {
  process.env.NODE_ENV = "production";
  process.env.JWT_SECRET = "too-short";
  const jwtUtils = require("../src/shared/utils/jwt");
  assert.throws(() => jwtUtils.generateToken({ a: 1 }), /at least 32 characters/);
});

test("5xx responses are masked in production", async () => {
  process.env.NODE_ENV = "production";
  const { sanitizeServerErrors } = require("../src/middleware/response-sanitizer.middleware");
  let sent;
  const res = { statusCode: 500, json: (b) => (sent = b) };
  const originalError = console.error;
  console.error = () => {};
  try {
    sanitizeServerErrors({ method: "GET", originalUrl: "/x" }, res, () => {});
    res.json({ success: false, message: "MongoServerError: connection refused at 10.0.0.5" });
  } finally {
    console.error = originalError;
  }
  assert.deepEqual(sent, { success: false, message: "Internal Server Error" });
});
