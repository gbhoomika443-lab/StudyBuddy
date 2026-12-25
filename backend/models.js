const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  Name: { type: String, required: true },
  Email: { type: String, required: true, unique: true },
  Gender: { type: String, default: null },
  PasswordHash: { type: String, required: true }
});

const taskSchema = new mongoose.Schema({
  UserId: { type: mongoose.Schema.Types.ObjectId, required: true },
  TaskText: { type: String, required: true },
  Subject: { type: String, default: "General" },
  DueDate: { type: Date, default: null },
  IsCompleted: { type: Boolean, default: false },
  IsHomework: { type: Boolean, default: false }
}, { timestamps: { createdAt: "CreatedAt", updatedAt: false } });

const calendarEventSchema = new mongoose.Schema({
  UserId: { type: mongoose.Schema.Types.ObjectId, required: true },
  Title: { type: String, required: true },
  EventDate: { type: Date, required: true },
  EventType: { type: String, default: "Other" },
  Description: { type: String, default: null }
}, { timestamps: { createdAt: "CreatedAt", updatedAt: false } });

const User = mongoose.model("User", userSchema);
const Task = mongoose.model("Task", taskSchema);
const CalendarEvent = mongoose.model("CalendarEvent", calendarEventSchema);

module.exports = { User, Task, CalendarEvent };