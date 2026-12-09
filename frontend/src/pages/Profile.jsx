import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Profile() {
  const { user, setUser } = useAuth();
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState(user.name);
  const [pwd, setPwd] = useState({ currentPassword: "", newPassword: "" });
  const [mobile, setMobile] = useState({ mobile: user.mobile || "", otp: "", sent: false });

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

  const saveName = (e) => {
    e.preventDefault();
    run(async () => {
      const { user } = await api("/api/auth/profile", { method: "PATCH", body: { name } });
      setUser(user);
      setInfo("Name updated");
    });
  };

  const savePassword = (e) => {
    e.preventDefault();
    run(async () => {
      const { user } = await api("/api/auth/profile/password", { method: "POST", body: pwd });
      setUser(user);
      setPwd({ currentPassword: "", newPassword: "" });
      setInfo(user.hasPassword ? "Password updated" : "Password set");
    });
  };

  const requestMobileOtp = (e) => {
    e.preventDefault();
    run(async () => {
      const res = await api("/api/auth/profile/mobile/request-otp", {
        method: "POST",
        body: { mobile: mobile.mobile },
      });
      setMobile({ ...mobile, sent: true });
      setInfo(res.message);
    });
  };

  const verifyMobileOtp = (e) => {
    e.preventDefault();
    run(async () => {
      const { user } = await api("/api/auth/profile/mobile/verify-otp", {
        method: "POST",
        body: { mobile: mobile.mobile, otp: mobile.otp },
      });
      setUser(user);
      setMobile({ mobile: user.mobile, otp: "", sent: false });
      setInfo("Mobile number linked");
    });
  };

  return (
    <div className="page">
      <h1>My Profile</h1>
      {error && <div className="alert alert-error">{error}</div>}
      {info && <div className="alert alert-info">{info}</div>}

      <div className="card">
        <h2>Name</h2>
        <form onSubmit={saveName} className="form">
          <label>
            Full name
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <button className="btn btn-primary" disabled={busy}>Save name</button>
        </form>
      </div>

      <div className="card">
        <h2>{user.hasPassword ? "Change password" : "Set a password"}</h2>
        <p className="muted">
          {user.hasPassword
            ? "Update the password used for email login."
            : `You signed up via ${user.authProvider}. Set a password here to also be able to log in with email + password.`}
        </p>
        <form onSubmit={savePassword} className="form">
          {user.hasPassword && (
            <label>
              Current password
              <input
                type="password"
                value={pwd.currentPassword}
                onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })}
                required
              />
            </label>
          )}
          <label>
            New password
            <input
              type="password"
              value={pwd.newPassword}
              onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })}
              required
            />
          </label>
          <button className="btn btn-primary" disabled={busy}>
            {user.hasPassword ? "Update password" : "Set password"}
          </button>
        </form>
      </div>

      <div className="card">
        <h2>Mobile number</h2>
        {user.mobile && !mobile.sent ? (
          <p className="muted">Linked: {user.mobile}</p>
        ) : null}
        <form onSubmit={mobile.sent ? verifyMobileOtp : requestMobileOtp} className="form">
          <label>
            {user.mobile ? "Change mobile number" : "Add a mobile number"}
            <input
              placeholder="e.g. 9876543210"
              value={mobile.mobile}
              onChange={(e) => setMobile({ ...mobile, mobile: e.target.value, sent: false })}
              required
            />
          </label>
          {mobile.sent && (
            <label>
              OTP <span className="muted">(printed in the backend console)</span>
              <input
                value={mobile.otp}
                onChange={(e) => setMobile({ ...mobile, otp: e.target.value })}
                required
              />
            </label>
          )}
          <button className="btn btn-primary" disabled={busy}>
            {busy ? "Please wait…" : mobile.sent ? "Verify OTP" : "Send OTP"}
          </button>
        </form>
      </div>

      <Link to="/dashboard" className="muted">← Back to Dashboard</Link>
    </div>
  );
}
