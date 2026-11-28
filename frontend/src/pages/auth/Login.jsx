import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Lock, User, AlertCircle, ArrowRight } from "lucide-react";
import "../../styles/auth.css";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogin = async (e, u = username, p = password) => {
    if (e) e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const user = await login(u, p);
      if (user.must_change_password) {
        navigate("/change-password", { replace: true });
        return;
      }

      const from = location.state?.from?.pathname;
      if (from && from !== "/login") {
        navigate(from, { replace: true });
      } else {
        if (user.role === "admin") navigate("/admin", { replace: true });
        else if (user.role === "teacher")
          navigate("/teacher", { replace: true });
        else if (user.role === "student")
          navigate("/student", { replace: true });
        else navigate("/", { replace: true });
      }
    } catch (err) {
      const apiError = err?.response?.data?.error;
      const message =
        (typeof apiError === "string" ? apiError : apiError?.message) ||
        err?.response?.data?.message ||
        err?.message ||
        "Login failed. Please check your credentials.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const setDemoCredentials = (u, p) => {
    setUsername(u);
    setPassword(p);
    handleLogin(null, u, p);
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">
            <img
              src="/logo.svg"
              alt="College Logo"
              style={{ width: "100%", height: "100%" }}
            />
          </div>
          <h1 className="auth-title">Welcome to IIIM</h1>
          <p className="auth-subtitle">
            Role-Based Attendance & Management Portal
          </p>
        </div>

        <div className="auth-body">
          {error && (
            <div
              className="alert-banner alert-banner-danger"
              style={{ marginBottom: "1.25rem", padding: "0.75rem 1rem" }}
            >
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>
                {typeof error === "string"
                  ? error
                  : error?.message ||
                    "Login failed. Please check your credentials."}
              </span>
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label" htmlFor="username">
                Username or Email
              </label>
              <div style={{ position: "relative" }}>
                <input
                  id="username"
                  type="text"
                  className="form-control"
                  style={{ paddingLeft: "2.5rem" }}
                  placeholder="e.g. admin or roll number"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
                <User
                  size={18}
                  style={{
                    position: "absolute",
                    left: "0.85rem",
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "#94a3b8",
                  }}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password">
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  id="password"
                  type="password"
                  className="form-control"
                  style={{ paddingLeft: "2.5rem" }}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <Lock
                  size={18}
                  style={{
                    position: "absolute",
                    left: "0.85rem",
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "#94a3b8",
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary auth-submit-btn"
              disabled={loading}
            >
              {loading ? (
                "Authenticating..."
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Switcher */}
          <div className="demo-accounts-box">
            <div className="demo-title">⚡ 1-Click Demo Accounts</div>
            <div className="demo-buttons-grid">
              <button
                type="button"
                className="demo-btn"
                onClick={() => setDemoCredentials("admin", "Admin@123")}
              >
                🔑 Admin
              </button>
              <button
                type="button"
                className="demo-btn"
                onClick={() => setDemoCredentials("dr.sharma", "Teacher@123")}
              >
                👨‍🏫 Teacher
              </button>
              <button
                type="button"
                className="demo-btn"
                onClick={() => setDemoCredentials("bca2024010", "Student@123")}
              >
                🎓 Student
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
