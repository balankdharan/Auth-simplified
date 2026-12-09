import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function AcceptInvite() {
  const { token } = useParams();
  const { setUser } = useAuth();
  const navigate = useNavigate();

  const [invite, setInvite] = useState(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", password: "" });
  const [accepted, setAccepted] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/api/team/invite-info/${token}`)
      .then(setInvite)
      .catch((err) => setError(err.message));
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await api(`/api/team/accept/${token}`, { method: "POST", body: form });
      setAccepted(res);
      setUser(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (accepted) {
    return (
      <div className="auth-page">
        <div className="card auth-card">
          <h1>🎉 Welcome aboard!</h1>
          <p>{accepted.message}</p>
          <div className="alert alert-info">
            Save this — <strong>Account ID: {accepted.ownerInfo.accountId}</strong>. You'll need it
            with your email &amp; password on the <em>Member sign-in</em> tab next time.
          </div>
          <button className="btn btn-primary" onClick={() => navigate("/dashboard")}>
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <h1>Join an account</h1>
        {error && <div className="alert alert-error">{error}</div>}
        {invite && (
          <>
            <p>
              <strong>{invite.inviterName}</strong> invited <strong>{invite.email}</strong> to join
              their account (ID: {invite.accountId}).
            </p>
            <p className="muted">
              You'll get these permissions: {invite.permissions.join(", ")}
            </p>
            <form onSubmit={handleSubmit} className="form">
              <label>
                Your name
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </label>
              <label>
                Set a password
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  minLength={6}
                  required
                />
              </label>
              <button className="btn btn-primary" disabled={busy}>
                {busy ? "Joining…" : "Accept invitation"}
              </button>
            </form>
          </>
        )}
        {!invite && !error && <p>Loading invitation…</p>}
      </div>
    </div>
  );
}
