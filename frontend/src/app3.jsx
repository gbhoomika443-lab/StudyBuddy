
import React, { useEffect, useState } from "react";
import "./app3.css";
import {
  getActivities,
  clearActivities,
  subscribeToHistory,
} from "./activityHistory";

function History({ activities: propActivities, onClearHistory }) {
  const [savedActivities, setSavedActivities] = useState(getActivities);
  const [filter, setFilter] = useState("All");
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  useEffect(() => {
    return subscribeToHistory(() => {
      setSavedActivities(getActivities());
    });
  }, []);

  // Use dashboard-provided activities when available.
  // Otherwise, use activities saved in localStorage.
  const activities = savedActivities;

  const filteredActivities =
    filter === "All"
      ? activities
      : activities.filter(
          (activity) =>
            (activity.section || "Other") === filter
        );

  const icons = {
    Added: "＋",
    Deleted: "♲",
    Completed: "✓",
    Edited: "✎",
    Updated: "↻",
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const countType = (type) =>
    activities.filter((activity) => activity.type === type).length;

  const sections = [
    ...new Set(
      activities.map((activity) => activity.section || "Other")
    ),
  ];

  const handleClearHistory = () => {
    // Clear locally saved history.
    clearActivities();

    // Also notify the dashboard if it manages history itself.
    onClearHistory?.();

    setSavedActivities([]);
    setShowClearConfirm(false);
  };

  return (
    <div className="history-page">
      <header className="history-header">
        <div className="history-heading">
          <span className="history-eyebrow">YOUR JOURNEY</span>
          <h1>Activity History</h1>
          <p>Keep track of everything happening in StudyBuddy.</p>
        </div>

        <button
          type="button"
          className="clear-history-btn"
          onClick={() => setShowClearConfirm(true)}
          disabled={activities.length === 0}
        >
          <span aria-hidden="true">♲</span>
          Clear History
        </button>
      </header>

      <section
        className="history-stats"
        aria-label="Activity statistics"
      >
        <div className="history-stat-card total-stat">
          <div className="stat-icon total-icon" aria-hidden="true">
            ☷
          </div>
          <div className="stat-info">
            <span>Total Activities</span>
            <h2>{activities.length}</h2>
          </div>
        </div>

        <div className="history-stat-card added-stat">
          <div className="stat-icon added-icon" aria-hidden="true">
            +
          </div>
          <div className="stat-info">
            <span>Items Added</span>
            <h2>{countType("Added")}</h2>
          </div>
        </div>

        <div className="history-stat-card deleted-stat">
          <div className="stat-icon deleted-icon" aria-hidden="true">
            ♲
          </div>
          <div className="stat-info">
            <span>Items Deleted</span>
            <h2>{countType("Deleted")}</h2>
          </div>
        </div>
      </section>

      <section className="history-content">
        <div className="history-list-header">
          <div>
            <h2>Recent Activity</h2>
            <p className="history-subtitle">
              A little progress every day adds up.
            </p>
          </div>

          <label className="history-filter">
            <span className="sr-only">Filter activities</span>
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="All">All Activities</option>
              {sections.map((section) => (
                <option key={section} value={section}>
                  {section}
                </option>
              ))}
            </select>
          </label>
        </div>

        {filteredActivities.length === 0 ? (
          <div className="history-empty">
            <div className="empty-icon" aria-hidden="true">
              ◷
            </div>

            <h3>
              {activities.length === 0
                ? "Your story starts here"
                : "No matching activities"}
            </h3>

            <p>
              {activities.length === 0
                ? "When you add, edit, complete, or delete something in your dashboard, its activity can appear here once that action is connected."
                : "Try selecting a different activity filter."}
            </p>

            {activities.length > 0 && filter !== "All" && (
              <button
                type="button"
                className="history-reset-filter"
                onClick={() => setFilter("All")}
              >
                Show all activities
              </button>
            )}
          </div>
        ) : (
          <div className="history-list">
            {filteredActivities.map((activity, index) => {
              const type = activity.type || "Updated";
              const section = activity.section || "Other";
              const typeClass = type.toLowerCase();

              return (
                <article
                  className="history-item"
                  key={activity.id ?? `${activity.date}-${index}`}
                  style={{ "--row-index": index }}
                >
                  <div
                    className={`history-icon ${typeClass}`}
                    aria-hidden="true"
                  >
                    {icons[type] || "•"}
                  </div>

                  <div className="history-details">
                    <h3>
                      {activity.action ||
                        `${section} ${type.toLowerCase()}`}
                    </h3>

                    <p>{activity.task || "No additional details"}</p>

                    <time
                      className="history-time"
                      dateTime={
                        activity.date &&
                        !Number.isNaN(new Date(activity.date).getTime())
                          ? new Date(activity.date).toISOString()
                          : undefined
                      }
                    >
                      {formatDate(activity.date)}
                    </time>
                  </div>

                  <span className={`history-badge ${typeClass}`}>
                    {section}
                  </span>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {showClearConfirm && (
        <div
          className="history-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowClearConfirm(false);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setShowClearConfirm(false);
            }
          }}
        >
          <div
            className="history-confirm-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="clear-history-title"
            aria-describedby="clear-history-description"
          >
            <div className="history-modal-icon" aria-hidden="true">
              ♲
            </div>

            <h2 id="clear-history-title">Clear History?</h2>

            <p id="clear-history-description">
              Are you sure you want to clear all your activity history?
              This will not delete your actual tasks, subjects, attendance,
              or timetable entries.
            </p>

            <div className="history-modal-actions">
              <button
                type="button"
                className="history-cancel-btn"
                onClick={() => setShowClearConfirm(false)}
                autoFocus
              >
                Cancel
              </button>

              <button
                type="button"
                className="history-confirm-clear-btn"
                onClick={handleClearHistory}
              >
                Clear History
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default History;
