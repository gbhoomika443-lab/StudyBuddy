const express = require("express");
const cors = require("cors");
const sql = require("mssql/msnodesqlv8");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
// Check whether the user is logged in
function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Please log in first." });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
}
if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is missing from your .env file");
}

// SQL Server configuration - keep the working settings
const dbConfig = {
  server: "localhost",
  port: 58520,
  database: "StudyBuddy",
  driver: "ODBC Driver 18 for SQL Server",
  options: {
    trustedConnection: true,
    trustServerCertificate: true,
    encrypt: false
  }
};

let pool;

// Homepage
app.get("/", (req, res) => {
  res.json({
    message: "StudyBuddy backend is running successfully!"
  });
});

// Database health check
app.get("/api/health", async (req, res) => {
  try {
    const result = await pool.request().query(
      "SELECT DB_NAME() AS databaseName"
    );

    res.json({
      status: "OK",
      message: "SQL Server connected successfully!",
      database: result.recordset[0].databaseName
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Database connection failed" });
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

    const existing = await pool.request()
      .input("Email", sql.NVarChar(255), cleanEmail)
      .query("SELECT Id FROM dbo.Users WHERE Email = @Email");

    if (existing.recordset.length > 0) {
      return res.status(409).json({
        message: "An account with this email already exists."
      });
    }

    // Never store plain-text passwords
    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.request()
      .input("Name", sql.NVarChar(100), cleanName)
      .input("Email", sql.NVarChar(255), cleanEmail)
      .input("Gender", sql.NVarChar(10), gender || null)
      .input("PasswordHash", sql.NVarChar(255), passwordHash)
      .query(`
        INSERT INTO dbo.Users (Name, Email, Gender, PasswordHash)
        OUTPUT INSERTED.Id, INSERTED.Name, INSERTED.Email, INSERTED.Gender
        VALUES (@Name, @Email, @Gender, @PasswordHash)
      `);

    const user = result.recordset[0];

    const token = jwt.sign(
      { userId: user.Id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      message: "Account created successfully!",
      token,
      user
    });

  } catch (error) {
    console.error("Registration error:", error.message);

    if (error.number === 2627 || error.number === 2601) {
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

    const result = await pool.request()
      .input("Email", sql.NVarChar(255), cleanEmail)
      .query(`
        SELECT Id, Name, Email, Gender, PasswordHash
        FROM dbo.Users
        WHERE Email = @Email
      `);

    if (result.recordset.length === 0) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    const user = result.recordset[0];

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
      { userId: user.Id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      message: "Login successful!",
      token,
      user: {
        Id: user.Id,
        Name: user.Name,
        Email: user.Email,
        Gender: user.Gender
      }
    });

  } catch (error) {
    console.error("Login error:", error.message);

    res.status(500).json({
      message: "Login failed. Please try again."
    });
  }
});

// Verify logged-in user
app.get("/api/me", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Please log in." });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const result = await pool.request()
      .input("Id", sql.Int, decoded.userId)
      .query(`
        SELECT Id, Name, Email, Gender
        FROM dbo.Users
        WHERE Id = @Id
      `);

    if (result.recordset.length === 0) {
      return res.status(401).json({ message: "User not found." });
    }

    res.json({ user: result.recordset[0] });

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
      return res.status(400).json({ message: "Task title is required" });
    }

    const result = await pool.request()
      .input("UserId", sql.Int, req.userId)
      .input("TaskText", sql.NVarChar(500), taskText.trim())
      .input("Subject", sql.NVarChar(100), subject || "General")
      .input("DueDate", sql.Date, dueDate || null)
      .input("IsHomework", sql.Bit, Boolean(isHomework))
      .query(`
        INSERT INTO dbo.Tasks
          (UserId, TaskText, Subject, DueDate, IsHomework)
        OUTPUT
          INSERTED.Id, INSERTED.TaskText, INSERTED.Subject,
          INSERTED.DueDate, INSERTED.IsCompleted,
          INSERTED.IsHomework, INSERTED.CreatedAt
        VALUES
          (@UserId, @TaskText, @Subject, @DueDate, @IsHomework)
      `);

    res.status(201).json(result.recordset[0]);
  } catch (error) {
    console.error("Add task error:", error);
    res.status(500).json({ message: "Could not save task" });
  }
});

// GET LOGGED-IN USER'S TASKS
app.get("/api/tasks", authenticateToken, async (req, res) => {
  try {
    const result = await pool.request()
      .input("UserId", sql.Int, req.userId)
      .query(`
        SELECT Id, TaskText, Subject, DueDate,
               IsCompleted, IsHomework, CreatedAt
        FROM dbo.Tasks
        WHERE UserId = @UserId
        ORDER BY CreatedAt DESC
      `);

    res.json(result.recordset);
  } catch (error) {
    console.error("Get tasks error:", error);
    res.status(500).json({ message: "Could not load tasks" });
  }
});

// UPDATE TASK COMPLETION
app.patch("/api/tasks/:id", authenticateToken, async (req, res) => {
  try {
    const { isCompleted } = req.body;

    if (typeof isCompleted !== "boolean") {
      return res.status(400).json({ message: "Invalid completion status" });
    }

    const result = await pool.request()
      .input("Id", sql.Int, Number(req.params.id))
      .input("UserId", sql.Int, req.userId)
      .input("IsCompleted", sql.Bit, isCompleted)
      .query(`
        UPDATE dbo.Tasks
        SET IsCompleted = @IsCompleted
        OUTPUT INSERTED.Id
        WHERE Id = @Id AND UserId = @UserId
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "Task not found" });
    }

    res.json({ message: "Task updated successfully" });
  } catch (error) {
    console.error("Update task error:", error);
    res.status(500).json({ message: "Could not update task" });
  }
});

// DELETE TASK
app.delete("/api/tasks/:id", authenticateToken, async (req, res) => {
  try {
    const result = await pool.request()
      .input("Id", sql.Int, Number(req.params.id))
      .input("UserId", sql.Int, req.userId)
      .query(`
        DELETE FROM dbo.Tasks
        OUTPUT DELETED.Id
        WHERE Id = @Id AND UserId = @UserId
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "Task not found" });
    }

    res.json({ message: "Task deleted successfully" });
  } catch (error) {
    console.error("Delete task error:", error);
    res.status(500).json({ message: "Could not delete task" });
  }
});

// CALENDAR EVENTS
// Paste these routes into server.js AFTER the DELETE TASK route
// and BEFORE the "// Start backend" section.

// ADD A CALENDAR EVENT
app.post("/api/calendar-events", authenticateToken, async (req, res) => {
  try {
    const { title, eventDate, eventType, description } = req.body;

    if (!title?.trim() || !eventDate) {
      return res.status(400).json({
        message: "Event name and date are required."
      });
    }

    const allowedTypes = ["Exam", "Assignment", "Study Plan", "Reminder", "Other"];
    const cleanType = allowedTypes.includes(eventType) ? eventType : "Other";

    const result = await pool.request()
      .input("UserId", sql.Int, req.userId)
      .input("Title", sql.NVarChar(150), title.trim())
      .input("EventDate", sql.Date, eventDate)
      .input("EventType", sql.NVarChar(30), cleanType)
      .input("Description", sql.NVarChar(1000), description?.trim() || null)
      .query(`
        INSERT INTO dbo.CalendarEvents
          (UserId, Title, EventDate, EventType, Description)
        OUTPUT
          INSERTED.Id, INSERTED.Title, INSERTED.EventDate,
          INSERTED.EventType, INSERTED.Description, INSERTED.CreatedAt
        VALUES
          (@UserId, @Title, @EventDate, @EventType, @Description)
      `);

    res.status(201).json(result.recordset[0]);
  } catch (error) {
    console.error("Add calendar event error:", error);
    res.status(500).json({ message: "Could not save calendar event." });
  }
});

// GET THE LOGGED-IN USER'S CALENDAR EVENTS
app.get("/api/calendar-events", authenticateToken, async (req, res) => {
  try {
    const result = await pool.request()
      .input("UserId", sql.Int, req.userId)
      .query(`
        SELECT Id, Title, EventDate, EventType, Description, CreatedAt
        FROM dbo.CalendarEvents
        WHERE UserId = @UserId
        ORDER BY EventDate ASC, CreatedAt ASC
      `);

    res.json(result.recordset);
  } catch (error) {
    console.error("Get calendar events error:", error);
    res.status(500).json({ message: "Could not load calendar events." });
  }
});

// DELETE A CALENDAR EVENT
app.delete("/api/calendar-events/:id", authenticateToken, async (req, res) => {
  try {
    const result = await pool.request()
      .input("Id", sql.Int, Number(req.params.id))
      .input("UserId", sql.Int, req.userId)
      .query(`
        DELETE FROM dbo.CalendarEvents
        OUTPUT DELETED.Id
        WHERE Id = @Id AND UserId = @UserId
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "Calendar event not found." });
    }

    res.json({ message: "Calendar event deleted successfully." });
  } catch (error) {
    console.error("Delete calendar event error:", error);
    res.status(500).json({ message: "Could not delete calendar event." });
  }
});
// Start backend
async function startServer() {
  try {
    pool = await sql.connect(dbConfig);

    console.log("SQL Server connected successfully!");

    app.listen(PORT, () => {
      console.log(
        `StudyBuddy backend running at http://localhost:${PORT}`
      );
    });

  } catch (error) {
    console.error("SQL Server connection failed:", error.message);
    process.exit(1);
  }
}

startServer();
