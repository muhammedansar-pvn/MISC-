const mongoose = require("mongoose");

const examRegistrationSchema = new mongoose.Schema(
  {
    examId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Exam",
      required: true,
    },

    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StudentProfile",
      required: true,
    },

    institutionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InstitutionProfile",
      required: false,
    },

    rollNumber: {
      type: String,
      required: true,
      trim: true,
    },

    registrationStatus: {
      type: String,
      required: true,
      enum: ["REGISTERED", "HALL_TICKET_ISSUED", "CANCELLED"],
      default: "REGISTERED",
    },

    // Exam fee is collected in person at the office; an administrator confirms it here.
    feePayment: {
      isPaid: { type: Boolean, default: false },
      amount: { type: Number, min: 0 },
      receiptNumber: { type: String, trim: true, maxlength: 50 },
      remarks: { type: String, trim: true, maxlength: 300 },
      confirmedAt: { type: Date },
      confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    },
  },
  {
    timestamps: true,
    collection: "examRegistrations",
  }
);

// Indexes
examRegistrationSchema.index({ examId: 1, studentId: 1 }, { unique: true });
examRegistrationSchema.index({ rollNumber: 1 }, { unique: true });

module.exports = mongoose.model("ExamRegistration", examRegistrationSchema);
