process.env.NODE_ENV = "test";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const app = require("../src/app");
const { startApp } = require("./helpers");

let srv;
before(async () => {
  srv = await startApp(app);
});
after(async () => {
  await srv.close();
});

test("GET /health answers without the database", async () => {
  const res = await fetch(`${srv.url}/health`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, "UP");
});

test("payment endpoints no longer exist", async () => {
  for (const path of ["/api/payments", "/api/payments/create-order", "/api/payments/webhook/razorpay"]) {
    const res = await fetch(`${srv.url}${path}`, { method: "POST" });
    assert.equal(res.status, 404, path);
  }
});

test("routes are only served under /api (no duplicate root mount)", async () => {
  const res = await fetch(`${srv.url}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  assert.equal(res.status, 404);
});

test("generic /api/auth/send-otp endpoint is removed", async () => {
  const res = await fetch(`${srv.url}/api/auth/send-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: "victim@example.com", purpose: "LOGIN_2FA" }),
  });
  assert.equal(res.status, 404);
});

test("protected routes reject missing and invalid tokens with 401", async () => {
  let res = await fetch(`${srv.url}/api/exams/exam-registrations`);
  assert.equal(res.status, 401);
  res = await fetch(`${srv.url}/api/exams/exam-registrations`, { headers: { Authorization: "Bearer not-a-jwt" } });
  assert.equal(res.status, 401);
});

test("office fee confirmation requires authentication", async () => {
  const res = await fetch(`${srv.url}/api/exams/exam-registrations/507f1f77bcf86cd799439011/confirm-office-fee`, {
    method: "POST",
  });
  assert.equal(res.status, 401);
});

test("oversized JSON bodies are rejected", async () => {
  const big = JSON.stringify({ data: "x".repeat(2 * 1024 * 1024) });
  const res = await fetch(`${srv.url}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: big,
  });
  assert.equal(res.status, 413);
});

test("auth validators enforce the password policy", async () => {
  const res = await fetch(`${srv.url}/api/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: "abc", password: "short1", confirmPassword: "short1" }),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(JSON.stringify(body.errors), /at least 8 characters/);
});

test("parent OTP routes validate input", async () => {
  const res = await fetch(`${srv.url}/api/auth/parent/request-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: ["not", "a", "string"] }),
  });
  assert.equal(res.status, 400);
});
