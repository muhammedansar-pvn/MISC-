const express = require("express");
const {
  handleCreateEvent,
  handleGetEvents,
  handleGetEventBySlug,
  handleUpdateEvent,
  handleRegisterForEvent,
  handleGetEventRegistrations,
} = require("./event.controller");
const { validateEvent, validateEventRegistration } = require("./event.validator");
const { requireAuth } = require("../../middleware/auth.middleware");
const { requireRole } = require("../../middleware/role.middleware");
const { createRateLimiter } = require("../../middleware/rate-limit.middleware");

const eventRegistrationLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many event registrations from this network. Please try again later.",
});

const router = express.Router();

// Public event browsing
router.get("/events", handleGetEvents);
router.get("/events/:slug", handleGetEventBySlug);

// Admin event management
router.post("/events", requireAuth, requireRole("ADMIN"), validateEvent, handleCreateEvent);
router.put("/events/:id", requireAuth, requireRole("ADMIN"), validateEvent, handleUpdateEvent);

// Event Registrations
router.post("/event-registrations", eventRegistrationLimiter, validateEventRegistration, handleRegisterForEvent);
router.get("/event-registrations", requireAuth, requireRole("ADMIN"), handleGetEventRegistrations);

module.exports = router;
