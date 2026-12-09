import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

const ALL_PERMISSIONS = [
  { id: "view-reports", label: "View reports" },
  { id: "manage-tasks", label: "Manage tasks" },
  { id: "billing", label: "Billing" },
];

function PermissionPicker({ value, onChange }) {
  const toggle = (perm) =>
    onChange(value.includes(perm) ? value.filter((p) => p !== perm) : [...value, perm]);
  return (
    <div className="perm-picker">
      {ALL_PERMISSIONS.map((p) => (
        <label key={p.id} className="perm-option">
          <input
            type="checkbox"
            checked={value.includes(p.id)}
            onChange={() => toggle(p.id)}
          />
          {p.label}
        </label>
      ))}
    </div>
  );
}

export default function Team() {
  const { user } = useAuth();
  const [team, setTeam] = useState({ members: [], invitations: [] });
  const [inviteForm, setInviteForm] = useState({ email: "", permissions: [] });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null); // { id, permissions }

  const load = () =>
    api("/api/team")
      .then(setTeam)
      .catch((err) => setError(err.message));

  useEffect(() => {
    load();
  }, []);

  const run = async (fn, successMsg) => {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await fn();
      if (successMsg) setNotice(successMsg);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const sendInvite = (e) => {
    e.preventDefault();
    run(
      () => api("/api/team/invite", { method: "POST", body: inviteForm }),
      "Invitation created — copy the link below and open it (email is mocked)."
    ).then(() => setInviteForm({ email: "", permissions: [] }));
  };

  const copyLink = (link) => {
    navigator.clipboard.writeText(
      `${link}\n\nAccount ID (needed to sign in): ${user.accountId}`
    );
    setNotice("Invite link + Account ID copied to clipboard");
  };

  const copyAccountId = () => {
    navigator.clipboard.writeText(user.accountId);
    setNotice("Account ID copied to clipboard");
  };

  return (
    <div className="page">
      <h1>Team &amp; Invitations</h1>
      <div className="card">
        <p className="muted" style={{ margin: 0 }}>
          Your Account ID — members need this (along with their email + password) to sign in on
          the "Member sign-in" tab. Share it with anyone you invite.
        </p>
        <div className="row" style={{ marginTop: "0.5rem" }}>
          <strong style={{ fontSize: "1.1em" }}>{user.accountId}</strong>
          <button className="btn btn-ghost" onClick={copyAccountId}>
            Copy Account ID
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-info">{notice}</div>}

      <section className="card">
        <h2>Invite a member</h2>
        <form onSubmit={sendInvite} className="form">
          <label>
            Email
            <input
              type="email"
              value={inviteForm.email}
              onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
              required
            />
          </label>
          <span className="label-text">Permissions</span>
          <PermissionPicker
            value={inviteForm.permissions}
            onChange={(permissions) => setInviteForm({ ...inviteForm, permissions })}
          />
          <button className="btn btn-primary" disabled={busy}>
            {busy ? "Sending…" : "Send invitation"}
          </button>
        </form>
      </section>

      <section className="card">
        <h2>Pending invitations</h2>
        {team.invitations.length === 0 && <p className="muted">No invitations yet.</p>}
        {team.invitations.map((inv) => (
          <div key={inv.id} className="row">
            <div>
              <strong>{inv.email}</strong>{" "}
              <span className={`badge badge-${inv.status}`}>{inv.status}</span>
              <div className="muted small">{inv.permissions.join(", ")}</div>
            </div>
            <div className="row-actions">
              {inv.inviteLink && (
                <>
                  <button className="btn btn-ghost" onClick={() => copyLink(inv.inviteLink)}>
                    Copy link
                  </button>
                  <button
                    className="btn btn-danger"
                    disabled={busy}
                    onClick={() =>
                      run(
                        () => api(`/api/team/invite/${inv.id}`, { method: "DELETE" }),
                        "Invitation revoked"
                      )
                    }
                  >
                    Revoke
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <h2>Members</h2>
        {team.members.length === 0 && <p className="muted">No members yet — send an invite above.</p>}
        {team.members.map((m) => (
          <div key={m._id} className="row">
            <div>
              <strong>{m.name}</strong> <span className="muted">({m.email})</span>
              {editing?.id === m._id ? (
                <PermissionPicker
                  value={editing.permissions}
                  onChange={(permissions) => setEditing({ ...editing, permissions })}
                />
              ) : (
                <div className="muted small">
                  {m.permissions.length ? m.permissions.join(", ") : "no permissions"}
                </div>
              )}
            </div>
            <div className="row-actions">
              {editing?.id === m._id ? (
                <>
                  <button
                    className="btn btn-primary"
                    disabled={busy}
                    onClick={() =>
                      run(
                        () =>
                          api(`/api/team/members/${m._id}`, {
                            method: "PATCH",
                            body: { permissions: editing.permissions },
                          }),
                        "Permissions updated"
                      ).then(() => setEditing(null))
                    }
                  >
                    Save
                  </button>
                  <button className="btn btn-ghost" onClick={() => setEditing(null)}>
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button
                    className="btn btn-ghost"
                    onClick={() => setEditing({ id: m._id, permissions: m.permissions })}
                  >
                    Edit permissions
                  </button>
                  <button
                    className="btn btn-danger"
                    disabled={busy}
                    onClick={() =>
                      run(
                        () => api(`/api/team/members/${m._id}`, { method: "DELETE" }),
                        "Member removed"
                      )
                    }
                  >
                    Remove
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
