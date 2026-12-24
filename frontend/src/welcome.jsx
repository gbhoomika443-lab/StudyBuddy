import React from "react";
import "./welcome.css";

export default function Welcome({ onGetStarted }) {
  return (
    <div className="welcome-page">
      <nav className="welcome-nav">
        <h2 className="welcome-logo">✦ StudyBuddy</h2>
        <span>Your personal study companion</span>
      </nav>

      <main className="welcome-content">
        <section className="welcome-left">
          <p className="welcome-tag">✨ YOUR STUDY JOURNEY STARTS HERE</p>

          <h1>
            Make studying
            <br />
            <span>more fun!</span>
          </h1>

          <p className="welcome-description">
            Organise your subjects, manage homework, track attendance,
            check your marks and achieve your academic goals.
          </p>

          <div className="welcome-features">
            <div>📚 Manage Subjects</div>
            <div>📝 Track Homework</div>
            <div>📅 Plan Your Days</div>
            <div>🏆 Track Progress</div>
          </div>

          <button
            className="welcome-button"
            onClick={onGetStarted}
          >
            Get Started <span>→</span>
          </button>

          <p className="welcome-small-text">
            One step at a time. One goal at a time. 💜
          </p>
        </section>

        <section className="welcome-right">
          <div className="anime-card">
            <div className="anime-glow"></div>

            <div className="anime-image">
              <img
                src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=700"
                alt="StudyBuddy student"
              />
            </div>

            <div className="floating-card floating-top">
              📚 Study time!
            </div>

            <div className="floating-card floating-bottom">
              ⭐ Small progress, big dreams!
            </div>
          </div>
        </section>
      </main>

      <footer className="welcome-footer">
        Made for students, with love 💜
      </footer>
    </div>
  );
}