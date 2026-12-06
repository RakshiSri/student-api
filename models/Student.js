const mongoose = require("mongoose");

const markSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: [true, "Subject is required."],
      trim: true
    },
    score: {
      type: Number,
      required: [true, "Score is required."]
    }
  },
  { _id: false }
);

const studentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Student name is required."],
    trim: true
  },
  rollNumber: {
    type: String,
    required: [true, "Roll number is required."],
    unique: true,
    trim: true
  },
  email: {
    type: String,
    required: [true, "Email is required."],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please provide a valid email address."]
  },
  marks: {
    type: [markSchema],
    default: []
  },
  enrolledAt: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  }
});

module.exports = mongoose.model("Student", studentSchema);
