
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { User, Task, CalendarEvent } = require("./models");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is missing from your .env file");
}

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI is missing from your .env file");
}

// Check whether the user is logged in
function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Please log in first."
    });
  }

  try {
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token."
    });
  }
}

// Convert MongoDB documents into the field names
// already used by the StudyBuddy frontend.
function formatUser(user) {
  return {
    Id: user._id.toString(),
    Name: user.Name,
    Email: user.Email,
    Gender: user.Gender
  };
}

function formatTask(task) {
  return {
    Id: task._id.toString(),
    TaskText: task.TaskText,
    Subject: task.Subject,
    DueDate: task.DueDate,
    IsCompleted: task.IsCompleted,
    IsHomework: task.IsHomework,
    CreatedAt: task.CreatedAt
  };
}

function formatCalendarEvent(event) {
  return {
    Id: event._id.toString(),
    Title: event.Title,
    EventDate: event.EventDate,
    EventType: event.EventType,
    Description: event.Description,
    CreatedAt: event.CreatedAt
  };
}

// Homepage
app.get("/", (req, res) => {
  res.json({
    message: "StudyBuddy backend is running successfully!"
  });
});

// Database health check
app.get("/api/health", async (req, res) => {
  try {
    await mongoose.connection.db.admin().ping();

    res.json({
      status: "OK",
      message: "MongoDB connected successfully!",
      database: mongoose.connection.name
    });
  } catch (error) {
    console.error("Health check error:", error.message);
    res.status(500).json({
      message: "Database connection failed"
    });
  }
});

// REGISTER
app.post("/api/register", async (req, res) => {
  try {
    const { name, email, password, gender } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        message: "Name, email and password are required."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters."
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    const existing = await User.findOne({
      Email: cleanEmail
    });

    if (existing) {
      return res.status(409).json({
        message: "An account with this email already exists."
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      Name: cleanName,
      Email: cleanEmail,
      Gender: gender || null,
      PasswordHash: passwordHash
    });

    const token = jwt.sign(
      { userId: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      message: "Account created successfully!",
      token,
      user: formatUser(user)
    });

  } catch (error) {
    console.error("Registration error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "This email is already registered."
      });
    }

    res.status(500).json({
      message: "Registration failed. Please try again."
    });
  }
});

// LOGIN
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        message: "Email and password are required."
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      Email: cleanEmail
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.PasswordHash || ""
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    const token = jwt.sign(
      { userId: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      message: "Login successful!",
      token,
      user: formatUser(user)
    });

  } catch (error) {
    console.error("Login error:", error.message);

    res.status(500).json({
      message: "Login failed. Please try again."
    });
  }
});

// VERIFY LOGGED-IN USER
app.get("/api/me", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Please log in."
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!mongoose.Types.ObjectId.isValid(decoded.userId)) {
      return res.status(401).json({
        message: "User not found."
      });
    }

    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        message: "User not found."
      });
    }

    res.json({
      user: formatUser(user)
    });

  } catch (error) {
    res.status(401).json({
      message: "Invalid or expired login token."
    });
  }
});

// ADD A TASK
app.post("/api/tasks", authenticateToken, async (req, res) => {
  try {
    const { taskText, subject, dueDate, isHomework } = req.body;

    if (!taskText || !taskText.trim()) {
      return res.status(400).json({
        message: "Task title is required"
      });
    }

    const task = await Task.create({
      UserId: req.userId,
      TaskText: taskText.trim(),
      Subject: subject || "General",
      DueDate: dueDate || null,
      IsHomework: Boolean(isHomework)
    });

    res.status(201).json(formatTask(task));

  } catch (error) {
    console.error("Add task error:", error);
    res.status(500).json({
      message: "Could not save task"
    });
  }
});

// GET LOGGED-IN USER'S TASKS
app.get("/api/tasks", authenticateToken, async (req, res) => {
  try {
    const tasks = await Task.find({
      UserId: req.userId
    }).sort({
      CreatedAt: -1
    });

    res.json(tasks.map(formatTask));

  } catch (error) {
    console.error("Get tasks error:", error);
    res.status(500).json({
      message: "Could not load tasks"
    });
  }
});

// UPDATE TASK COMPLETION
app.patch("/api/tasks/:id", authenticateToken, async (req, res) => {
  try {
    const { isCompleted } = req.body;

    if (typeof isCompleted !== "boolean") {
      return res.status(400).json({
        message: "Invalid completion status"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: req.params.id,
        UserId: req.userId
      },
      {
        IsCompleted: isCompleted
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    res.json({
      message: "Task updated successfully"
    });

  } catch (error) {
    console.error("Update task error:", error);
    res.status(500).json({
      message: "Could not update task"
    });
  }
});

// DELETE TASK
app.delete("/api/tasks/:id", authenticateToken, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      UserId: req.userId
    });

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    res.json({
      message: "Task deleted successfully"
    });

  } catch (error) {
    console.error("Delete task error:", error);
    res.status(500).json({
      message: "Could not delete task"
    });
  }
});

// ADD A CALENDAR EVENT
app.post("/api/calendar-events", authenticateToken, async (req, res) => {
  try {
    const { title, eventDate, eventType, description } = req.body;

    if (!title?.trim() || !eventDate) {
      return res.status(400).json({
        message: "Event name and date are required."
      });
    }

    const allowedTypes = [
      "Exam",
      "Assignment",
      "Study Plan",
      "Reminder",
      "Other"
    ];

    const cleanType = allowedTypes.includes(eventType)
      ? eventType
      : "Other";

    const event = await CalendarEvent.create({
      UserId: req.userId,
      Title: title.trim(),
      EventDate: eventDate,
      EventType: cleanType,
      Description: description?.trim() || null
    });

    res.status(201).json(formatCalendarEvent(event));

  } catch (error) {
    console.error("Add calendar event error:", error);
    res.status(500).json({
      message: "Could not save calendar event."
    });
  }
});

// GET THE LOGGED-IN USER'S CALENDAR EVENTS
app.get("/api/calendar-events", authenticateToken, async (req, res) => {
  try {
    const events = await CalendarEvent.find({
      UserId: req.userId
    }).sort({
      EventDate: 1,
      CreatedAt: 1
    });

    res.json(events.map(formatCalendarEvent));

  } catch (error) {
    console.error("Get calendar events error:", error);
    res.status(500).json({
      message: "Could not load calendar events."
    });
  }
});

// DELETE A CALENDAR EVENT
app.delete("/api/calendar-events/:id", authenticateToken, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        message: "Calendar event not found."
      });
    }

    const event = await CalendarEvent.findOneAndDelete({
      _id: req.params.id,
      UserId: req.userId
    });

    if (!event) {
      return res.status(404).json({
        message: "Calendar event not found."
      });
    }

    res.json({
      message: "Calendar event deleted successfully."
    });

  } catch (error) {
    console.error("Delete calendar event error:", error);
    res.status(500).json({
      message: "Could not delete calendar event."
    });
  }
});

// START BACKEND
async function startServer() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB connected successfully!");

    app.listen(PORT, () => {
      console.log(
        `StudyBuddy backend running on port ${PORT}`
      );
    });

  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
}

startServer();
