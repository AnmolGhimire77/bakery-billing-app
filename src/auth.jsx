
import React, { useState } from "react";
import "./auth.css";

export default function Auth({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      return setError("Password must be at least 6 characters.");
    }

    const accounts = JSON.parse(
      localStorage.getItem("crumbpilotAccounts") || "[]"
    );

    if (mode === "signup") {
      if (!name.trim()) return setError("Enter your name.");
      if (password !== confirm)
        return setError("Passwords do not match.");

      if (accounts.some(a => a.email === email)) {
        return setError("Email already registered.");
      }

      const account = { name, email, password };

      localStorage.setItem(
        "crumbpilotAccounts",
        JSON.stringify([...accounts, account])
      );

      onLogin({ name, email });
    } else {
      const account = accounts.find(
        a => a.email === email && a.password === password
      );

      if (!account) {
        return setError("Invalid email or password.");
      }

      onLogin({ name: account.name, email });
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-banner">
        <div className="auth-logo">C</div>
        <h1>CrumbPilot</h1>
        <p>Bakery Sales & Billing System</p>

        <div className="banner-content">
          <h2>Manage Your Bakery Business Smarter.</h2>
          <p>
            Manage sales, create bills, track payments
            and simplify your daily bakery operations.
          </p>
        </div>

        <span className="banner-footer">
          FRESHLY BAKED. SMARTLY MANAGED.
        </span>
      </div>

      <div className="auth-form-section">
        <form className="auth-form" onSubmit={handleSubmit}>
          <span className="auth-label">
            {mode === "login" ? "WELCOME BACK" : "GET STARTED"}
          </span>

          <h2>
            {mode === "login"
              ? "Sign In"
              : "Create Account"}
          </h2>

          <p>
            {mode === "login"
              ? "Login to access your billing dashboard."
              : "Register to start using CrumbPilot."}
          </p>

          {mode === "signup" && (
            <label>
              Full Name
              <input
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            </label>
          )}

          <label>
            Email Address
            <input
              type="email"
              placeholder="example@gmail.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </label>

          <label>
            Password
            <div className="password-box">
              <input
                type={show ? "text" : "password"}
                placeholder="Enter password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
              <button type="button" onClick={() => setShow(!show)}>
                {show ? "Hide" : "Show"}
              </button>
            </div>
          </label>

          {mode === "signup" && (
            <label>
              Confirm Password
              <input
                type="password"
                placeholder="Confirm password"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                required
              />
            </label>
          )}

          {error && <div className="auth-error">{error}</div>}

          <button className="auth-button" type="submit">
            {mode === "login" ? "Login" : "Create Account"}
          </button>

          <div className="auth-switch">
            {mode === "login"
              ? "Don't have an account?"
              : "Already have an account?"}

            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setError("");
              }}
            >
              {mode === "login" ? " Sign Up" : " Login"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
