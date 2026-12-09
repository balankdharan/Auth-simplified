import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

const TABS = [
  { id: "email", label: "Email" },
  { id: "mobile", label: "Mobile OTP" },
  { id: "google", label: "Google" },
  { id: "member", label: "Member sign-in" },
];

export default function Login() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("email");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  // per-tab state
  const [email, setEmail] = useState({ email: "", password: "" });
  const [mobile, setMobile] = useState({ mobile: "", otp: "", name: "", sent: false, newUser: false });
  const [member, setMember] = useState({ accountId: "", email: "", password: "" });

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  const run = async (fn) => {
    setError("");
    setInfo("");
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const finishLogin = (user) => {
    setUser(user);
    navigate("/dashboard");
  };

  const submitEmail = (e) => {
    e.preventDefault();
    run(async () => {
      const { user } = await api("/api/auth/login", { method: "POST", body: email });
      finishLogin(user);
    });
  };

  const requestOtp = (e) => {
    e.preventDefault();
    run(async () => {
      const res = await api("/api/auth/otp/request", {
        method: "POST",
        body: { mobile: mobile.mobile },
      });
      setMobile({ ...mobile, sent: true, newUser: res.newUser });
      setInfo(res.message);
    });
  };

  const verifyOtp = (e) => {
    e.preventDefault();
    run(async () => {
      const { user } = await api("/api/auth/otp/verify", {
        method: "POST",
        body: { mobile: mobile.mobile, otp: mobile.otp, name: mobile.name },
      });
      finishLogin(user);
    });
  };

  const submitMember = (e) => {
    e.preventDefault();
    run(async () => {
      const { user } = await api("/api/auth/member-login", { method: "POST", body: member });
      finishLogin(user);
    });
  };

  const handleGoogle = (credentialResponse) => {
    run(async () => {
      const { user } = await api("/api/auth/google", {
        method: "POST",
        body: { credential: credentialResponse.credential },
      });
      finishLogin(user);
    });
  };

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <h1>Welcome back</h1>
        <div className="tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`tab ${tab === t.id ? "tab-active" : ""}`}
              onClick={() => {
                setTab(t.id);
                setError("");
                setInfo("");
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {info && <div className="alert alert-info">{info}</div>}

        {tab === "email" && (
          <form onSubmit={submitEmail} className="form">
            <label>
              Email
              <input
                type="email"
                value={email.email}
                onChange={(e) => setEmail({ ...email, email: e.target.value })}
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={email.password}
                onChange={(e) => setEmail({ ...email, password: e.target.value })}
                required
              />
            </label>
            <button className="btn btn-primary" disabled={busy}>
              {busy ? "Logging in…" : "Log in"}
            </button>
          </form>
        )}

        {tab === "mobile" && (
          <form onSubmit={mobile.sent ? verifyOtp : requestOtp} className="form">
            <label>
              Mobile number
              <input
                placeholder="e.g. 9876543210"
                value={mobile.mobile}
                onChange={(e) => setMobile({ ...mobile, mobile: e.target.value, sent: false })}
                required
              />
            </label>
            {mobile.sent && (
              <>
                <label>
                  OTP <span className="muted">(printed in the backend console)</span>
                  <input
                    value={mobile.otp}
                    onChange={(e) => setMobile({ ...mobile, otp: e.target.value })}
                    required
                  />
                </label>
                {mobile.newUser && (
                  <label>
                    Your name <span className="muted">(new account)</span>
                    <input
                      value={mobile.name}
                      onChange={(e) => setMobile({ ...mobile, name: e.target.value })}
                    />
                  </label>
                )}
              </>
            )}
            <button className="btn btn-primary" disabled={busy}>
              {busy ? "Please wait…" : mobile.sent ? "Verify OTP" : "Send OTP"}
            </button>
            {mobile.sent && (
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                onClick={requestOtp}
              >
                Resend OTP
              </button>
            )}
          </form>
        )}

        {tab === "google" && (
          <div className="google-tab">
            {googleClientId ? (
              <GoogleLogin
                onSuccess={handleGoogle}
                onError={() => setError("Google sign-in failed. Please try again.")}
              />
            ) : (
              <div className="alert alert-info">
                Set <code>VITE_GOOGLE_CLIENT_ID</code> in <code>frontend/.env</code> (and{" "}
                <code>GOOGLE_CLIENT_ID</code> in the backend <code>.env</code>) to enable Google
                sign-in. See the README for setup steps.
              </div>
            )}
          </div>
        )}

        {tab === "member" && (
          <form onSubmit={submitMember} className="form">
            <p className="muted">
              Invited to someone's account? Sign in with their Account ID — like AWS IAM.
            </p>
            <label>
              Account ID
              <input
                placeholder="12-digit account id"
                value={member.accountId}
                onChange={(e) => setMember({ ...member, accountId: e.target.value.trim() })}
                required
              />
            </label>
            <label>
              Email
              <input
                type="email"
                value={member.email}
                onChange={(e) => setMember({ ...member, email: e.target.value })}
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={member.password}
                onChange={(e) => setMember({ ...member, password: e.target.value })}
                required
              />
            </label>
            <button className="btn btn-primary" disabled={busy}>
              {busy ? "Logging in…" : "Member log in"}
            </button>
          </form>
        )}

        <p className="muted">
          New here? <Link to="/signup">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
