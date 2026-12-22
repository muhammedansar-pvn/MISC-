const Event = require("./event.model");
const EventRegistration = require("./event-registration.model");

// Events
const createEvent = async (data) => Event.create(data);
const getEvents = async (filter = {}, pagination = null) => {
  if (pagination) {
    const [data, total] = await Promise.all([
      Event.find(filter).sort({ eventDate: 1 }).skip(pagination.skip).limit(pagination.limit).lean(),
      Event.countDocuments(filter),
    ]);
    return { data, total };
  }
  return Event.find(filter).sort({ eventDate: 1 }).lean();
};
const getEventBySlug = async (slug) => Event.findOne({ slug }).lean();
const updateEvent = async (id, data) => Event.findByIdAndUpdate(id, data, { returnDocument: "after" });

// Event Registrations
const registerForEvent = async (data) => {
  const event = await Event.findById(data.eventId).lean();
  if (!event) throw new Error("Event not found");

  if (!event.isRegistrationOpen || event.status === "CANCELLED" || event.status === "COMPLETED") {
    throw new Error("Registration for this event is closed");
  }

  // Public registrations always start as PENDING; only an administrator can confirm them.
  return EventRegistration.create({ ...data, registrationStatus: "PENDING" });
};

const getEventRegistrations = async (filter = {}, pagination = null) => {
  if (pagination) {
    const [data, total] = await Promise.all([
      EventRegistration.find(filter)
        .populate("eventId", "title slug eventDate location venue")
        .populate("userId", "name email username role")
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .lean(),
      EventRegistration.countDocuments(filter),
    ]);
    return { data, total };
  }
  return EventRegistration.find(filter)
    .populate("eventId", "title slug eventDate location venue")
    .populate("userId", "name email username role")
    .sort({ createdAt: -1 })
    .lean();
};

const updateEventRegistrationStatus = async (id, registrationStatus) => {
  return EventRegistration.findByIdAndUpdate(id, { registrationStatus }, { returnDocument: "after", runValidators: true });
};

module.exports = {
  createEvent,
  getEvents,
  getEventBySlug,
  updateEvent,
  registerForEvent,
  getEventRegistrations,
  updateEventRegistrationStatus,
};
