
import { useEffect, useMemo, useState } from "react";
import "./app2.css";
import History from "./app3";
import { getActivities, logActivity } from "./activityHistory";

const API_BASE = "https://studybuddy-backend-bq4g.onrender.com";

function getTaskDate(value) {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);
  const date = new Date(value);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function mapApiTask(task) {
  return {
    id: task.Id,
    title: task.TaskText,
    subject: task.Subject || "General",
    due: getTaskDate(task.DueDate),
    done: Boolean(task.IsCompleted),
    homework: Boolean(task.IsHomework),
  };
}

function mapApiEvent(event) {
  return {
    id: event.Id,
    title: event.Title,
    date: getTaskDate(event.EventDate),
    type: event.EventType || "Other",
  };
}

const initialSubjects = ["Mathematics", "Physics", "Chemistry"];

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: "🏠" },
  { id: "subjects", label: "Subjects", icon: "📚" },
  { id: "marks", label: "Marks", icon: "📝" },
  { id: "timetable", label: "Timetable", icon: "🗂️" },
  { id: "homework", label: "Homework Plans", icon: "📖" },
  { id: "attendance", label: "Attendance", icon: "✅" },
  { id: "calendar", label: "Calendar", icon: "📅" },
  { id: "timer", label: "Study Timer", icon: "⏱️" },
  { id: "history", label: "History", icon: "🔄" },
];

function todayString() {
  const date = new Date();
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function formatDate(date) {
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function formatFullDate(dateString) {
  return new Date(`${dateString}T12:00:00`).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

const eventColors = {
  Exam: { background: "#ffe1e8", color: "#c43c65", emoji: "📝" },
  Assignment: { background: "#e5e0ff", color: "#6548bd", emoji: "📚" },
  "Study Plan": { background: "#dff5e9", color: "#27845a", emoji: "🌱" },
  Reminder: { background: "#fff0d8", color: "#bd7620", emoji: "🔔" },
  Other: { background: "#e2efff", color: "#3674b9", emoji: "✨" },
};

export default function App2({ name = "Student", gender = "girl", onLogout }) {
  const [page, setPage] = useState("dashboard");
  const [subjects, setSubjects] = useState(initialSubjects);
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    const loadTasks = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          setTasks([]);
          return;
        }

        const response = await fetch(`${API_BASE}/api/tasks`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) throw new Error("Could not load tasks");
        const data = await response.json();
        setTasks(data.map(mapApiTask));
      } catch (error) {
        console.error("Loading tasks failed:", error);
        alert("Could not load your tasks. Check that the backend is running and try logging in again.");
      }
    };

    loadTasks();
  }, []);

  const [activities, setActivities] = useState(getActivities);

  const recordActivity = (type, section, action, details) => {
    logActivity(type, section, action, details);
    setActivities(getActivities());
  };

  const [newSubject, setNewSubject] = useState("");
  const [newTask, setNewTask] = useState("");
  const [taskSubject, setTaskSubject] = useState(initialSubjects[0]);
  const [taskDue, setTaskDue] = useState("");
  const [showCelebration, setShowCelebration] = useState(false);

  const [marks, setMarks] = useState([]);
  const [markSubject, setMarkSubject] = useState(initialSubjects[0]);
  const [markName, setMarkName] = useState("");
  const [markScore, setMarkScore] = useState("");
  const [markTotal, setMarkTotal] = useState("100");

  const [timetable, setTimetable] = useState([]);
  const [classDay, setClassDay] = useState("Monday");
  const [classTime, setClassTime] = useState("");
  const [classSubject, setClassSubject] = useState(initialSubjects[0]);

  const [homeworkTitle, setHomeworkTitle] = useState("");
  const [homeworkSubject, setHomeworkSubject] = useState(initialSubjects[0]);
  const [homeworkDue, setHomeworkDue] = useState("");

  const [attendance, setAttendance] = useState([]);
  const [attendanceSubject, setAttendanceSubject] = useState(initialSubjects[0]);

  const [calendarView, setCalendarView] = useState("month");
  const [calendarDate, setCalendarDate] = useState(() => new Date());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(null);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [showEventForm, setShowEventForm] = useState(false);
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState(todayString());
  const [eventType, setEventType] = useState("Study Plan");
  const [savingEvent, setSavingEvent] = useState(false);

  useEffect(() => {
    const loadCalendarEvents = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;

        const response = await fetch(`${API_BASE}/api/calendar-events`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) throw new Error("Could not load calendar events");
        const data = await response.json();
        setCalendarEvents(data.map(mapApiEvent));
      } catch (error) {
        console.error("Loading calendar events failed:", error);
        alert("Could not load calendar events. Check that the backend is running.");
      }
    };

    loadCalendarEvents();
  }, []);

  const [timerMinutes, setTimerMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return undefined;

    const interval = setInterval(() => {
      setSecondsLeft((seconds) => {
        if (seconds <= 1) {
          clearInterval(interval);
          setTimerRunning(false);
          setShowCelebration(true);
          recordActivity("Completed", "Study Timer", "Completed focus session", `${timerMinutes}-minute study session`);
          return 0;
        }
        return seconds - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timerRunning]);

  useEffect(() => {
    if (!showCelebration) return undefined;

    const timeout = setTimeout(() => setShowCelebration(false), 2600);
    return () => clearTimeout(timeout);
  }, [showCelebration]);

  const completedTasks = tasks.filter((task) => task.done).length;
  const progress = tasks.length
    ? Math.round((completedTasks / tasks.length) * 100)
    : 0;

  const attendancePresent = attendance.filter(
    (item) => item.status === "Present"
  ).length;

  const attendanceTotal = attendance.length;

  const attendancePercent = attendanceTotal
    ? Math.round((attendancePresent / attendanceTotal) * 100)
    : 0;

  const averageMarks = marks.length
    ? Math.round(
        marks.reduce(
          (sum, mark) =>
            sum + (Number(mark.score) / Number(mark.total || 1)) * 100,
          0
        ) / marks.length
      )
    : 0;

  const addSubject = (event) => {
    event.preventDefault();

    const subject = newSubject.trim();
    if (!subject) return;

    if (subjects.some((item) => item.toLowerCase() === subject.toLowerCase())) {
      alert("That subject already exists.");
      return;
    }

    setSubjects((current) => [...current, subject]);
    recordActivity("Added", "Subjects", "Added subject", subject);
    setTaskSubject(subject);
    setMarkSubject(subject);
    setClassSubject(subject);
    setHomeworkSubject(subject);
    setAttendanceSubject(subject);
    setNewSubject("");
  };

  const deleteSubject = (subject) => {
    recordActivity("Deleted", "Subjects", "Deleted subject", subject);
    setSubjects((current) => current.filter((item) => item !== subject));

    const fallbackSubject = subjects.find((item) => item !== subject) || "";
    if (taskSubject === subject) setTaskSubject(fallbackSubject);
    if (markSubject === subject) setMarkSubject(fallbackSubject);
    if (classSubject === subject) setClassSubject(fallbackSubject);
    if (homeworkSubject === subject) setHomeworkSubject(fallbackSubject);
    if (attendanceSubject === subject) setAttendanceSubject(fallbackSubject);
  };

  const addTask = async (event) => {
    event.preventDefault();
    if (!newTask.trim()) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE}/api/tasks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          taskText: newTask.trim(),
          subject: taskSubject || subjects[0] || "General",
          dueDate: taskDue || null,
          isHomework: false,
        }),
      });

      if (!response.ok) throw new Error("Could not save task");
      const savedTask = await response.json();
      setTasks((current) => [...current, mapApiTask(savedTask)]);
      recordActivity("Added", "Tasks", "Added task", newTask.trim());
      setNewTask("");
      setTaskDue("");
    } catch (error) {
      console.error("Add task error:", error);
      alert("Could not save task. Please try again.");
    }
  };

  const toggleTask = async (id) => {
    const selected = tasks.find((task) => task.id === id);
    if (!selected) return;

    try {
      const token = localStorage.getItem("token");
      const nextDone = !selected.done;
      const response = await fetch(`${API_BASE}/api/tasks/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isCompleted: nextDone }),
      });

      if (!response.ok) throw new Error("Could not update task");

      setTasks((current) =>
        current.map((task) =>
          task.id === id ? { ...task, done: nextDone } : task
        )
      );

      if (nextDone) {
        setShowCelebration(true);
        recordActivity("Completed", "Tasks", "Completed task", selected.title);
      } else {
        recordActivity("Edited", "Tasks", "Marked task incomplete", selected.title);
      }
    } catch (error) {
      console.error("Update task error:", error);
      alert("Could not update task. Please try again.");
    }
  };

  const deleteTask = async (id) => {
    const selected = tasks.find((task) => task.id === id);
    if (!selected) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE}/api/tasks/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Could not delete task");

      setTasks((current) => current.filter((task) => task.id !== id));
      recordActivity("Deleted", "Tasks", "Deleted task", selected.title);
    } catch (error) {
      console.error("Delete task error:", error);
      alert("Could not delete task. Please try again.");
    }
  };

  const addMark = (event) => {
    event.preventDefault();

    const score = Number(markScore);
    const total = Number(markTotal);

    if (
      !markName.trim() ||
      !Number.isFinite(score) ||
      !Number.isFinite(total) ||
      total <= 0 ||
      score < 0 ||
      score > total
    ) {
      alert("Enter a test name and valid marks (score cannot exceed total).");
      return;
    }

    setMarks((current) => [
      ...current,
      {
        id: Date.now(),
        name: markName.trim(),
        subject: markSubject,
        score,
        total,
      },
    ]);

    recordActivity("Added", "Marks", "Added marks", `${markName.trim()} — ${score}/${total} (${markSubject})`);

    setMarkName("");
    setMarkScore("");
  };

  const addClass = (event) => {
    event.preventDefault();

    if (!classTime.trim()) return;

    setTimetable((current) => [
      ...current,
      {
        id: Date.now(),
        day: classDay,
        time: classTime.trim(),
        subject: classSubject,
      },
    ]);

    recordActivity("Added", "Timetable", "Added class", `${classSubject} — ${classDay}, ${classTime.trim()}`);
    setClassTime("");
  };

  const addHomework = async (event) => {
    event.preventDefault();
    if (!homeworkTitle.trim()) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE}/api/tasks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          taskText: homeworkTitle.trim(),
          subject: homeworkSubject || subjects[0] || "General",
          dueDate: homeworkDue || null,
          isHomework: true,
        }),
      });

      if (!response.ok) throw new Error("Could not save homework");
      const savedTask = await response.json();

      setTasks((current) => [...current, mapApiTask(savedTask)]);
      recordActivity("Added", "Homework", "Added homework", homeworkTitle.trim());
      setHomeworkTitle("");
      setHomeworkDue("");
    } catch (error) {
      console.error("Add homework error:", error);
      alert("Could not save homework. Please try again.");
    }
  };

  const markAttendance = (status) => {
    recordActivity("Added", "Attendance", `Marked ${status}`, `${attendanceSubject} — ${todayString()}`);
    setAttendance((current) => [
      ...current,
      {
        id: Date.now(),
        subject: attendanceSubject,
        date: todayString(),
        status,
      },
    ]);
  };

  const resetTimer = (minutes = timerMinutes) => {
    setTimerRunning(false);
    setTimerMinutes(minutes);
    setSecondsLeft(minutes * 60);
  };

  const openEventForm = (date = todayString()) => {
    setEventDate(date);
    setEventTitle("");
    setEventType("Study Plan");
    setShowEventForm(true);
  };

  const addCalendarEvent = async (event) => {
    event.preventDefault();
    if (!eventTitle.trim() || !eventDate) return;

    setSavingEvent(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE}/api/calendar-events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: eventTitle.trim(),
          eventDate,
          eventType,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Could not save calendar event");
      }

      const savedEvent = await response.json();
      setCalendarEvents((current) => [...current, mapApiEvent(savedEvent)]);
      setSelectedCalendarDate(eventDate);
      recordActivity("Added", "Calendar", "Added calendar event", `${eventTitle.trim()} — ${eventDate}`);
      setShowEventForm(false);
      setEventTitle("");
    } catch (error) {
      console.error("Add calendar event error:", error);
      alert(error.message || "Could not save calendar event. Please try again.");
    } finally {
      setSavingEvent(false);
    }
  };

  const deleteCalendarEvent = async (id) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE}/api/calendar-events/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error("Could not delete calendar event");

      const selected = calendarEvents.find((item) => item.id === id);
      setCalendarEvents((current) => current.filter((item) => item.id !== id));

      if (selected) {
        recordActivity("Deleted", "Calendar", "Deleted calendar event", selected.title);
      }
    } catch (error) {
      console.error("Delete calendar event error:", error);
      alert("Could not delete calendar event. Please try again.");
    }
  };

  const shiftCalendar = (amount) => {
    setCalendarDate((current) => {
      const next = new Date(current);

      if (calendarView === "week") {
        next.setDate(next.getDate() + amount * 7);
      } else {
        next.setMonth(next.getMonth() + amount);
      }

      return next;
    });
  };

  const calendarDays = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const start = new Date(firstDay);

    if (calendarView === "month") {
      start.setDate(1 - firstDay.getDay());
    } else {
      start.setDate(calendarDate.getDate() - calendarDate.getDay());
    }

    const count = calendarView === "month" ? 42 : 7;

    return Array.from({ length: count }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [calendarDate, calendarView]);

  const selectedDateEvents = calendarEvents.filter(
    (item) => item.date === selectedCalendarDate
  );

  const selectedDateTasks = tasks.filter(
    (item) => item.due === selectedCalendarDate
  );

  const pageTitle =
    navItems.find((item) => item.id === page)?.label || "Dashboard";

  const clock = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(
    secondsLeft % 60
  ).padStart(2, "0")}`;

  return (
    <div className={`study-app ${gender === "boy" ? "boy-theme" : "girl-theme"}`}>
      <style>{`
        .calendar-day-button {
          width: 100%;
          min-height: 112px;
          border: 1px solid #e7eaf2;
          border-radius: 10px;
          padding: 8px;
          text-align: left;
          background: #fff;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          gap: 5px;
          transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease;
          overflow: hidden;
          font: inherit;
          color: inherit;
        }
        .calendar-day-button:hover {
          transform: translateY(-3px);
          border-color: #bba4f2;
          box-shadow: 0 5px 16px #8065bd20;
        }
        .calendar-day-button.is-selected {
          border: 2px solid #9270d6;
          background: #faf7ff;
        }
        .calendar-day-button.outside-month {
          opacity: .42;
        }
        .calendar-day-number {
          font-weight: 700;
          font-size: 14px;
        }
        .calendar-day-button.is-today .calendar-day-number {
          background: #9270d6;
          color: white;
          width: 26px;
          height: 26px;
          border-radius: 50%;
          display: grid;
          place-items: center;
        }
        .calendar-event-preview {
          display: block;
          width: 100%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          border-radius: 5px;
          padding: 3px 5px;
          font-size: 10px;
          font-weight: 600;
        }
        .calendar-popup-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(30, 23, 48, .38);
          z-index: 1000;
          display: flex;
          justify-content: flex-end;
          animation: calendarFadeIn .2s ease;
        }
        .calendar-popup {
          width: min(440px, 100%);
          height: 100%;
          overflow-y: auto;
          background: #fff;
          padding: 28px;
          box-shadow: -12px 0 40px #251a4530;
          animation: calendarSlideIn .32s cubic-bezier(.2,.8,.2,1);
        }
        @keyframes calendarFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes calendarSlideIn {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
        .calendar-popup-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 24px;
        }
        .calendar-popup-header h2 {
          margin: 5px 0;
          font-size: 24px;
        }
        .calendar-popup-close {
          border: 0;
          background: #f1edf8;
          color: #624b91;
          border-radius: 50%;
          width: 38px;
          height: 38px;
          cursor: pointer;
          font-size: 22px;
          flex-shrink: 0;
        }
        .calendar-popup-card {
          border-radius: 15px;
          padding: 16px;
          margin-bottom: 12px;
          animation: calendarCardIn .3s ease both;
          border: 1px solid #00000008;
        }
        @keyframes calendarCardIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .calendar-popup-card h3 {
          margin: 8px 0 5px;
          font-size: 17px;
        }
        .calendar-popup-card p {
          margin: 0;
          font-size: 13px;
        }
        .calendar-popup-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        .calendar-popup-delete {
          border: 0;
          background: #ffffffa8;
          border-radius: 8px;
          cursor: pointer;
          padding: 6px 9px;
        }
        .calendar-empty {
          text-align: center;
          padding: 32px 15px;
          background: #faf8ff;
          border: 1px dashed #d7cbed;
          border-radius: 15px;
          margin-bottom: 18px;
        }
        .calendar-empty span {
          font-size: 36px;
        }
        .calendar-empty p {
          color: #777;
          font-size: 14px;
        }
        .calendar-popup-add {
          width: 100%;
          margin-top: 12px;
        }
        .calendar-task-card {
          background: #f0f5ff;
          border-radius: 12px;
          padding: 12px;
          margin-bottom: 9px;
          color: #41618f;
          font-size: 14px;
        }
        @media (max-width: 600px) {
          .calendar-popup { padding: 20px; }
          .calendar-day-button { min-height: 85px; padding: 5px; }
          .calendar-event-preview { font-size: 9px; }
        }
      `}</style>

      <aside className="study-sidebar">
        <div className="study-brand">
          <span className="study-brand-icon">✦</span>
          <div>
            <strong>StudyBuddy</strong>
            <small>Your study space</small>
          </div>
        </div>

        <div className="study-nav-label">MENU</div>

        <nav className="study-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`study-nav-item ${page === item.id ? "active" : ""}`}
              onClick={() => setPage(item.id)}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <span>🌱</span>
          <p>Small steps every day add up.</p>
          {onLogout && (
            <button
              type="button"
              className="sidebar-logout"
              onClick={onLogout}
            >
              Log out
            </button>
          )}
        </div>
      </aside>

      <main className="study-main">
        <header className="study-topbar">
          <div>
            <p className="eyebrow">YOUR PERSONAL STUDY SPACE</p>
            <h1>{pageTitle}</h1>
          </div>

          <div className="profile-chip">
            <span className="profile-avatar">👋</span>
            <span>Hi, {name}!</span>
          </div>
        </header>

        <div key={page} className="study-page">
          {page === "history" && (
            <History
              activities={activities}
              onClearHistory={() => setActivities(getActivities())}
            />
          )}

          {page === "dashboard" && (
            <>
              <section className="welcome-banner">
                <div>
                  <p className="eyebrow">A LITTLE PROGRESS IS STILL PROGRESS</p>
                  <h2>You’ve got this, {name.split(" ")[0]}! 🌷</h2>
                  <p>Let’s make today a good study day.</p>
                </div>
                <span className="banner-emoji">📚✨</span>
              </section>

              <section className="stats-grid">
                <article className="stat-card">
                  <span>📚</span>
                  <p>Subjects</p>
                  <strong>{subjects.length}</strong>
                </article>

                <article className="stat-card">
                  <span>✅</span>
                  <p>Tasks completed</p>
                  <strong>{completedTasks}/{tasks.length}</strong>
                </article>

                <article className="stat-card">
                  <span>📈</span>
                  <p>Task progress</p>
                  <strong>{progress}%</strong>
                </article>

                <article className="stat-card">
                  <span>📝</span>
                  <p>Average marks</p>
                  <strong>{marks.length ? `${averageMarks}%` : "—"}</strong>
                </article>
              </section>

              <div className="dashboard-columns">
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Today's tasks</h3>
                      <p>Your next small wins</p>
                    </div>
                    <button className="text-button" onClick={() => setPage("homework")}>
                      View all →
                    </button>
                  </div>

                  <TaskList tasks={tasks.slice(0, 4)} onToggle={toggleTask} onDelete={deleteTask} />
                </section>

                <section className="panel mini-calendar">
                  <div className="panel-heading">
                    <div>
                      <h3>Calendar</h3>
                      <p>{calendarDate.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</p>
                    </div>
                    <button className="text-button" onClick={() => setPage("calendar")}>
                      Open →
                    </button>
                  </div>

                  <p className="calendar-today">
                    {new Date().toLocaleDateString(undefined, {
                      weekday: "long",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                  <p className="muted">Plan your homework, exams, and study sessions in one place.</p>
                </section>
              </div>
            </>
          )}

          {page === "subjects" && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Your subjects</h3>
                  <p>Add a subject, then create tasks for it.</p>
                </div>
              </div>

              <form className="inline-form" onSubmit={addSubject}>
                <input
                  aria-label="New subject"
                  placeholder="e.g. Biology"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                />
                <button className="primary-button">+ Add subject</button>
              </form>

              <div className="subject-grid">
                {subjects.map((subject) => (
                  <article className="subject-card" key={subject}>
                    <span>📘</span>
                    <h3>{subject}</h3>
                    <p>{tasks.filter((task) => task.subject === subject).length} task(s)</p>
                    <div className="button-row">
                      <button
                        type="button"
                        className="small-button"
                        onClick={() => {
                          setTaskSubject(subject);
                          setHomeworkSubject(subject);
                          setPage("homework");
                        }}
                      >
                        View tasks →
                      </button>
                      <button
                        type="button"
                        className="delete-button"
                        onClick={() => deleteSubject(subject)}
                        aria-label={`Delete ${subject}`}
                        title={`Delete ${subject}`}
                      >
                        🗑️
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {page === "homework" && (
            <div className="content-stack">
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Add a homework plan</h3>
                    <p>Choose a subject and due date.</p>
                  </div>
                </div>

                <form className="form-grid" onSubmit={addHomework}>
                  <label>
                    Homework title
                    <input required value={homeworkTitle} onChange={(e) => setHomeworkTitle(e.target.value)} placeholder="e.g. Finish worksheet" />
                  </label>

                  <label>
                    Subject
                    <select value={homeworkSubject} onChange={(e) => setHomeworkSubject(e.target.value)}>
                      {subjects.map((subject) => <option key={subject}>{subject}</option>)}
                    </select>
                  </label>

                  <label>
                    Due date
                    <input type="date" value={homeworkDue} onChange={(e) => setHomeworkDue(e.target.value)} />
                  </label>

                  <button className="primary-button">+ Add homework</button>
                </form>
              </section>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Homework & tasks</h3>
                    <p>Check off finished work or delete a task.</p>
                  </div>
                </div>
                <TaskList tasks={tasks} onToggle={toggleTask} onDelete={deleteTask} />
              </section>
            </div>
          )}

          {page === "marks" && (
            <div className="content-stack">
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Add marks</h3>
                    <p>Track tests and exam results.</p>
                  </div>
                </div>

                <form className="form-grid" onSubmit={addMark}>
                  <label>
                    Test name
                    <input required value={markName} onChange={(e) => setMarkName(e.target.value)} placeholder="e.g. Unit test 1" />
                  </label>

                  <label>
                    Subject
                    <select value={markSubject} onChange={(e) => setMarkSubject(e.target.value)}>
                      {subjects.map((subject) => <option key={subject}>{subject}</option>)}
                    </select>
                  </label>

                  <label>
                    Marks obtained
                    <input required type="number" min="0" value={markScore} onChange={(e) => setMarkScore(e.target.value)} />
                  </label>

                  <label>
                    Total marks
                    <input required type="number" min="1" value={markTotal} onChange={(e) => setMarkTotal(e.target.value)} />
                  </label>

                  <button className="primary-button">+ Save marks</button>
                </form>
              </section>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Marks overview</h3>
                    <p>Average: {marks.length ? `${averageMarks}%` : "No marks added yet"}</p>
                  </div>
                </div>

                {marks.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr><th>Test</th><th>Subject</th><th>Score</th><th>Percentage</th><th></th></tr>
                      </thead>
                      <tbody>
                        {marks.map((mark) => (
                          <tr key={mark.id}>
                            <td>{mark.name}</td>
                            <td>{mark.subject}</td>
                            <td>{mark.score}/{mark.total}</td>
                            <td>{Math.round((mark.score / mark.total) * 100)}%</td>
                            <td>
                              <button
                                className="delete-button"
                                onClick={() => {
                                  recordActivity("Deleted", "Marks", "Deleted marks", `${mark.name} (${mark.subject})`);
                                  setMarks((current) => current.filter((item) => item.id !== mark.id));
                                }}
                                aria-label={`Delete ${mark.name}`}
                              >🗑️</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <EmptyState text="Your saved marks will appear here." />}
              </section>
            </div>
          )}

          {page === "timetable" && (
            <div className="content-stack">
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Add a class</h3>
                    <p>Build your weekly timetable.</p>
                  </div>
                </div>

                <form className="form-grid" onSubmit={addClass}>
                  <label>
                    Day
                    <select value={classDay} onChange={(e) => setClassDay(e.target.value)}>
                      {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => <option key={day}>{day}</option>)}
                    </select>
                  </label>

                  <label>
                    Time
                    <input required value={classTime} onChange={(e) => setClassTime(e.target.value)} placeholder="e.g. 9:00–10:00 AM" />
                  </label>

                  <label>
                    Subject
                    <select value={classSubject} onChange={(e) => setClassSubject(e.target.value)}>
                      {subjects.map((subject) => <option key={subject}>{subject}</option>)}
                    </select>
                  </label>

                  <button className="primary-button">+ Add class</button>
                </form>
              </section>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Weekly timetable</h3>
                    <p>Your classes at a glance</p>
                  </div>
                </div>

                {timetable.length ? (
                  <div className="timetable-list">
                    {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => (
                      <div className="timetable-day" key={day}>
                        <strong>{day}</strong>
                        <div>
                          {timetable.filter((item) => item.day === day).map((item) => (
                            <span className="class-pill" key={item.id}>
                              {item.time} · {item.subject}
                              <button
                                onClick={() => {
                                  recordActivity("Deleted", "Timetable", "Deleted class", `${item.subject} — ${item.day}, ${item.time}`);
                                  setTimetable((current) => current.filter((entry) => entry.id !== item.id));
                                }}
                                aria-label="Delete class"
                              >×</button>
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <EmptyState text="Add your first class to start your timetable." />}
              </section>
            </div>
          )}

          {page === "attendance" && (
            <div className="content-stack">
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Mark attendance</h3>
                    <p>Record attendance for today.</p>
                  </div>
                </div>

                <label className="single-label">
                  Subject
                  <select value={attendanceSubject} onChange={(e) => setAttendanceSubject(e.target.value)}>
                    {subjects.map((subject) => <option key={subject}>{subject}</option>)}
                  </select>
                </label>

                <div className="button-row">
                  <button className="primary-button" onClick={() => markAttendance("Present")}>✓ Present</button>
                  <button className="secondary-button" onClick={() => markAttendance("Absent")}>✕ Absent</button>
                </div>

                <div className="attendance-summary">
                  <strong>{attendancePercent}%</strong>
                  <span>attendance recorded ({attendancePresent} present out of {attendanceTotal})</span>
                </div>
              </section>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Attendance history</h3>
                    <p>Records added in this session</p>
                  </div>
                </div>

                {attendance.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr><th>Date</th><th>Subject</th><th>Status</th><th></th></tr>
                      </thead>
                      <tbody>
                        {[...attendance].reverse().map((item) => (
                          <tr key={item.id}>
                            <td>{item.date}</td>
                            <td>{item.subject}</td>
                            <td>
                              <span className={item.status === "Present" ? "status-present" : "status-absent"}>{item.status}</span>
                            </td>
                            <td>
                              <button
                                className="delete-button"
                                onClick={() => {
                                  recordActivity("Deleted", "Attendance", "Deleted attendance record", `${item.subject} — ${item.status} — ${item.date}`);
                                  setAttendance((current) => current.filter((entry) => entry.id !== item.id));
                                }}
                              >🗑️</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <EmptyState text="Your attendance records will appear here." />}
              </section>
            </div>
          )}

          {page === "calendar" && (
            <section className="panel">
              <div className="panel-heading calendar-controls">
                <div>
                  <h3>Study calendar</h3>
                  <p>Click any date to see your events and plans.</p>
                </div>

                <div className="button-row">
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => openEventForm(selectedCalendarDate || todayString())}
                  >
                    + Add Event
                  </button>
                  
                  <button
                    className="secondary-button"
                    onClick={() => setCalendarView("month")}
                  >Month</button>
                  <button
                    className="secondary-button"
                    onClick={() => setCalendarView("week")}
                  >Week</button>
                </div>
              </div>

              {showEventForm && (
                <form
                  onSubmit={addCalendarEvent}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                    gap: "14px",
                    padding: "18px",
                    marginBottom: "20px",
                    border: "1px solid #dce5f2",
                    borderRadius: "14px",
                    background: "#f8fbff",
                  }}
                >
                  <label style={{ display: "grid", gap: "6px" }}>
                    Event name
                    <input
                      required
                      maxLength={150}
                      value={eventTitle}
                      onChange={(e) => setEventTitle(e.target.value)}
                      placeholder="e.g. Maths exam"
                    />
                  </label>

                  <label style={{ display: "grid", gap: "6px" }}>
                    Date
                    <input
                      required
                      type="date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                    />
                  </label>

                  <label style={{ display: "grid", gap: "6px" }}>
                    Event type
                    <select value={eventType} onChange={(e) => setEventType(e.target.value)}>
                      <option>Exam</option>
                      <option>Assignment</option>
                      <option>Study Plan</option>
                      <option>Reminder</option>
                      <option>Other</option>
                    </select>
                  </label>

                  <div className="button-row" style={{ gridColumn: "1 / -1" }}>
                    <button className="primary-button" disabled={savingEvent}>
                      {savingEvent ? "Saving..." : "Save Event"}
                    </button>
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => setShowEventForm(false)}
                    >Cancel</button>
                  </div>
                </form>
              )}

              <div className="calendar-toolbar">
                <button className="small-button" onClick={() => shiftCalendar(-1)}>← Previous</button>
                <strong>
                  {calendarView === "month"
                    ? calendarDate.toLocaleDateString(undefined, { month: "long", year: "numeric" })
                    : `Week of ${formatDate(calendarDays[0])}`}
                </strong>
                <button className="small-button" onClick={() => shiftCalendar(1)}>Next →</button>
              </div>

              <div className={`calendar-grid ${calendarView === "week" ? "week-view" : ""}`}>
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                  <div className="calendar-weekday" key={day}>{day}</div>
                ))}

                {calendarDays.map((date) => {
                  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
                  const dayTasks = tasks.filter((task) => task.due === key);
                  const dayEvents = calendarEvents.filter((item) => item.date === key);

                  return (
                    <button
                      type="button"
                      key={key}
                      className={`calendar-day-button ${
                        date.getMonth() !== calendarDate.getMonth() && calendarView === "month" ? "outside-month" : ""
                      } ${key === todayString() ? "is-today" : ""} ${
                        selectedCalendarDate === key ? "is-selected" : ""
                      }`}
                      onClick={() => {
                        setSelectedCalendarDate(key);
                        setShowEventForm(false);
                      }}
                      aria-label={`${formatFullDate(key)}. ${dayEvents.length} events and ${dayTasks.length} tasks`}
                    >
                      <span className="calendar-day-number">{date.getDate()}</span>

                      {dayTasks.slice(0, 2).map((task) => (
                        <small
                          className="calendar-event-preview"
                          key={`task-${task.id}`}
                          style={{ background: "#e5efff", color: "#41618f" }}
                        >
                          📌 {task.title}
                        </small>
                      ))}

                      {dayEvents.slice(0, 3).map((item) => {
                        const color = eventColors[item.type] || eventColors.Other;
                        return (
                          <small
                            className="calendar-event-preview"
                            key={`event-${item.id}`}
                            style={{ background: color.background, color: color.color }}
                          >
                            {color.emoji} {item.title}
                          </small>
                        );
                      })}

                      {dayEvents.length + dayTasks.length > 5 && (
                        <small style={{ fontSize: "10px", color: "#777" }}>
                          + more
                        </small>
                      )}
                    </button>
                  );
                })}
              </div>

              <p className="muted calendar-note">
                Homework due dates and your saved events appear here. Click any date to view all its plans.
              </p>
            </section>
          )}

          {page === "timer" && (
            <section className="panel timer-panel">
              <span className="timer-emoji">⏳</span>
              <p className="eyebrow">FOCUS TIME</p>
              <h2>{clock}</h2>
              <p className="muted">One small focus session at a time.</p>

              <div className="button-row timer-presets">
                {[15, 25, 45, 60].map((minutes) => (
                  <button
                    key={minutes}
                    className={`secondary-button ${timerMinutes === minutes ? "selected" : ""}`}
                    onClick={() => resetTimer(minutes)}
                  >
                    {minutes} min
                  </button>
                ))}
              </div>

              <div className="button-row timer-actions">
                <button
                  className="primary-button"
                  onClick={() => {
                    if (secondsLeft === 0) resetTimer(timerMinutes);
                    setTimerRunning((running) => !running);
                  }}
                >
                  {timerRunning ? "Pause" : "Start focus"}
                </button>
                <button className="secondary-button" onClick={() => resetTimer()}>Reset</button>
              </div>
            </section>
          )}
        </div>
      </main>

      {selectedCalendarDate && page === "calendar" && (
        <div
          className="calendar-popup-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedCalendarDate(null);
              setShowEventForm(false);
            }
          }}
        >
          <section
            className="calendar-popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="calendar-popup-title"
          >
            <div className="calendar-popup-header">
              <div>
                <p className="eyebrow">YOUR DAILY PLAN ✨</p>
                <h2 id="calendar-popup-title">
                  {formatFullDate(selectedCalendarDate)}
                </h2>
                <p className="muted">
                  {selectedDateEvents.length + selectedDateTasks.length} item(s) planned
                </p>
              </div>

              <button
                type="button"
                className="calendar-popup-close"
                onClick={() => {
                  setSelectedCalendarDate(null);
                  setShowEventForm(false);
                }}
                aria-label="Close calendar popup"
              >
                ×
              </button>
            </div>

            {selectedDateTasks.length > 0 && (
              <div style={{ marginBottom: "20px" }}>
                <h3 style={{ marginBottom: "12px" }}>📌 Due tasks</h3>
                {selectedDateTasks.map((task) => (
                  <div className="calendar-task-card" key={task.id}>
                    <strong>{task.title}</strong>
                    <p style={{ margin: "5px 0 0" }}>
                      {task.subject} {task.homework ? "· Homework" : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <h3 style={{ marginBottom: "14px" }}>📅 Events for this date</h3>

            {selectedDateEvents.length > 0 ? (
              selectedDateEvents.map((item, index) => {
                const color = eventColors[item.type] || eventColors.Other;

                return (
                  <article
                    className="calendar-popup-card"
                    key={item.id}
                    style={{
                      background: color.background,
                      color: color.color,
                      animationDelay: `${index * 70}ms`,
                    }}
                  >
                    <div className="calendar-popup-card-top">
                      <span style={{ fontSize: "13px", fontWeight: 700 }}>
                        {color.emoji} {item.type}
                      </span>

                      <button
                        type="button"
                        className="calendar-popup-delete"
                        onClick={() => deleteCalendarEvent(item.id)}
                        aria-label={`Delete ${item.title}`}
                        title="Delete event"
                      >
                        🗑️
                      </button>
                    </div>

                    <h3>{item.title}</h3>
                    <p>{formatFullDate(item.date)}</p>
                  </article>
                );
              })
            ) : (
              <div className="calendar-empty">
                <span>🌷</span>
                <h3>No events yet!</h3>
                <p>This day is waiting for a new plan. Add an event to get started.</p>
              </div>
            )}

            
          </section>
        </div>
      )}

      {showCelebration && (
        <div
          className="celebration-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Congratulations"
        >
          <div className="celebration-card">
            <div className="celebration-sparkles">✨ 🎉 ✨</div>
            <div className="celebration-face">🥳</div>
            <h2>You did it!</h2>
            <p>Every little step counts. Keep shining! 💖</p>
            <button className="primary-button" onClick={() => setShowCelebration(false)}>
              Yay! ✨
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function TaskList({ tasks, onToggle, onDelete }) {
  if (!tasks.length) {
    return <EmptyState text="No tasks yet. Add one to get started!" />;
  }

  return (
    <div className="task-list">
      {tasks.map((task) => (
        <div className={`task-row ${task.done ? "task-done" : ""}`} key={task.id}>
          <label className="task-check">
            <input
              type="checkbox"
              checked={task.done}
              onChange={() => onToggle(task.id)}
            />
            <span className="custom-check">{task.done ? "✓" : ""}</span>
          </label>

          <div className="task-details">
            <strong>{task.title}</strong>
            <small>
              {task.subject}
              {task.due ? ` · Due ${task.due}` : ""}
              {task.homework ? " · Homework" : ""}
            </small>
          </div>

          <button
            className="delete-button"
            onClick={() => onDelete(task.id)}
            aria-label={`Delete ${task.title}`}
            title="Delete task"
          >
            🗑️
          </button>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div className="empty-state">
      <span>🌷</span>
      <p>{text}</p>
    </div>
  );
}
