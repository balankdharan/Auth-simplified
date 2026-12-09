import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Signup() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  // Google signup needs no form fields — name & email come from the Google
  // token; the backend creates the account on first sign-in.
  const handleGoogle = async (credentialResponse) => {
    setError("");
    setBusy(true);
    try {
      const { user } = await api("/api/auth/google", {
        method: "POST",
        body: { credential: credentialResponse.credential },
      });
      setUser(user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { user } = await api("/api/auth/signup", { method: "POST", body: form });
      setUser(user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <h1>Create your account</h1>
        <p className="muted">You'll become an account owner and can invite members later.</p>
        {error && <div className="alert alert-error">{error}</div>}

        {googleClientId ? (
          <div className="google-tab">
            <GoogleLogin
              text="signup_with"
              onSuccess={handleGoogle}
              onError={() => setError("Google sign-up failed. Please try again.")}
            />
          </div>
        ) : (
          <p className="muted small">
            (Google one-click signup available once <code>VITE_GOOGLE_CLIENT_ID</code> is set — see
            README.)
          </p>
        )}
        <div className="divider">or sign up with email</div>

        <form onSubmit={handleSubmit} className="form">
          <label>
            Name
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>
          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              minLength={6}
              required
            />
          </label>
          <button className="btn btn-primary" disabled={busy}>
            {busy ? "Creating…" : "Sign up"}
          </button>
        </form>
        <p className="muted">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
