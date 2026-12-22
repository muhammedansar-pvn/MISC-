const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
    },

    pendingEmail: {
      type: String,
      lowercase: true,
      trim: true,
    },

    username: {
      type: String,
      lowercase: true,
      trim: true,
    },

    passwordHash: {
      type: String,
      select: false,
    },

    role: {
      type: String,
      required: true,
      enum: ["ADMIN", "PRINCIPAL", "HOD", "FACULTY", "STUDENT", "PARENT", "INSTITUTION"],
    },

    status: {
      type: String,
      required: true,
      enum: ["PENDING_SETUP", "PENDING_EMAIL_VERIFICATION", "EMAIL_VERIFIED", "ACTIVE", "SUSPENDED", "INVITED", "INACTIVE"],
    },

    department: {
      type: String,
      trim: true,
    },

    mobile: {
      type: String,
      trim: true,
    },

    emailVerified: {
      type: Boolean,
      default: false,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },

    // Incremented to revoke every issued session token (password change, logout-all)
    tokenVersion: {
      type: Number,
      default: 0,
    },

    // Brute-force protection
    failedLoginAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    lockUntil: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true,
    collection: "users",
  }
);

// Changing the password signs the user out everywhere
userSchema.pre("save", async function bumpTokenVersionOnPasswordChange() {
  if (!this.isNew && this.isModified("passwordHash")) {
    this.tokenVersion = (this.tokenVersion || 0) + 1;
  }
});

// Indexes
userSchema.index({ username: 1 }, { unique: true, sparse: true });
userSchema.index({ email: 1 }, { unique: true, sparse: true });
userSchema.index({ role: 1, status: 1, isDeleted: 1 });

module.exports = mongoose.model("User", userSchema);
