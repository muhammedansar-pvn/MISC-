const mongoose = require("mongoose");

const getMongoUri = () => {
  const uri = process.env.MONGODB_URI;
  if (!uri || !uri.trim()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("FATAL: MONGODB_URI must be explicitly set in production.");
    }
    return "mongodb://localhost:27017/misc";
  }
  return uri.trim();
};

const connectDB = async () => {
  try {
    const uri = getMongoUri();
    await mongoose.connect(uri);

    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
