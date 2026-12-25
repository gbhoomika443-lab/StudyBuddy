
import { useState } from "react";
import "./App.css";
import App2 from "./app2";
import Welcome from "./welcome";

const API_URL = "https://studybuddy-backend-bq4g.onrender.com";

function App() {
  const [gender, setGender] = useState(
    localStorage.getItem("gender") || "girl"
  );

  const [mode, setMode] = useState("signup");

  const [name, setName] = useState(
    localStorage.getItem("userName") || ""
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showDashboard, setShowDashboard] = useState(
    !!localStorage.getItem("token")
  );

  const [showWelcome, setShowWelcome] = useState(
    !localStorage.getItem("token")
  );

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(event) {
    event.preventDefault();
    setMessage("");

    if (!name.trim() || !email.trim() || password.length < 8) {
      setMessage(
        "Please enter all details. Password must be at least 8 characters."
      );
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, gender }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Signup failed.");
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("userName", data.user.Name);
      localStorage.setItem("gender", data.user.Gender || "girl");

      setName(data.user.Name);
      setGender(data.user.Gender || "girl");
      setShowDashboard(true);
    } catch (error) {
      setMessage(error.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(event) {
    event.preventDefault();
    setMessage("");

    if (!email.trim() || !password) {
      setMessage("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed.");
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("userName", data.user.Name);
      localStorage.setItem("gender", data.user.Gender || "girl");

      setName(data.user.Name);
      setGender(data.user.Gender || "girl");
      setShowDashboard(true);
    } catch (error) {
      setMessage(error.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("userName");
    localStorage.removeItem("gender");

    setName("");
    setEmail("");
    setPassword("");
    setGender("girl");
    setMode("login");
    setMessage("");
    setShowDashboard(false);
    setShowWelcome(true);
  }

  // Existing dashboard
  if (showDashboard) {
    return (
      <App2
        name={name}
        gender={gender}
        onLogout={handleLogout}
      />
    );
  }

  // New welcome page
  if (showWelcome) {
    return (
      <Welcome
        onGetStarted={() => {
          setShowWelcome(false);
        }}
      />
    );
  }

  // Existing login and signup page
  return (
    <main className={`app ${gender}`}>
      <section className="register-card">
        <div className="logo">📚 StudyBuddy</div>
        <p className="tagline">Your little space to grow ✨</p>

        {mode === "signup" ? (
          <>
            <h1>Let's get started!</h1>
            <p className="subtitle">
              Create your account and start your study journey 💕
            </p>

            <div className="gender-options">
              <button
                type="button"
                className={`gender-card ${gender === "girl" ? "selected" : ""}`}
                onClick={() => setGender("girl")}
              >
                <span className="avatar">🎀</span>
                <strong>Girl</strong>
                <span>Pink theme</span>
              </button>

              <button
                type="button"
                className={`gender-card ${gender === "boy" ? "selected" : ""}`}
                onClick={() => setGender("boy")}
              >
                <span className="avatar">🧢</span>
                <strong>Boy</strong>
                <span>Blue theme</span>
              </button>
            </div>

            <form onSubmit={handleSignup}>
              <label htmlFor="name">Your name</label>
              <input
                id="name"
                type="text"
                placeholder="e.g. Ravi"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <label htmlFor="signup-email">Email address</label>
              <input
                id="signup-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label htmlFor="signup-password">Create a password</label>
              <input
                id="signup-password"
                type="password"
                placeholder="At least 8 characters"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button
                className="submit-button"
                type="submit"
                disabled={loading}
              >
                {loading ? "Creating account..." : "Create my account ✨"}
              </button>
            </form>

            <p className="footer-note">
              Small steps every day lead to big dreams 🌷
            </p>

            <p className="switch-text">
              Already have an account?{" "}
              <button
                type="button"
                className="switch-button"
                onClick={() => {
                  setMode("login");
                  setMessage("");
                }}
              >
                Log In
              </button>
            </p>
          </>
        ) : (
          <>
            <h1>Welcome Back! 💖</h1>
            <p className="subtitle">
              Log in to continue your study journey.
            </p>

            <form onSubmit={handleLogin}>
              <label htmlFor="login-email">Email address</label>
              <input
                id="login-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button
                className="submit-button"
                type="submit"
                disabled={loading}
              >
                {loading ? "Logging in..." : "Log In →"}
              </button>
            </form>

            <p className="switch-text">
              Don't have an account?{" "}
              <button
                type="button"
                className="switch-button"
                onClick={() => {
                  setMode("signup");
                  setMessage("");
                }}
              >
                Sign Up
              </button>
            </p>
          </>
        )}

        {message && <p className="form-message">{message}</p>}
      </section>
    </main>
  );
}

export default App;
