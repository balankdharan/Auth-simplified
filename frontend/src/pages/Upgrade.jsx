import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

const PLANS = [
  {
    id: "editor",
    name: "Editor",
    price: 9,
    icon: "✏️",
    perks: ["Everything in Free", "Editor Panel access", "Content & review tools"],
  },
  {
    id: "admin",
    name: "Admin",
    price: 19,
    icon: "🛡️",
    perks: ["Everything in Editor", "Admin Panel access", "Full platform control"],
  },
];

export default function Upgrade() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [plan, setPlan] = useState(null);
  const [card, setCard] = useState({ cardName: "", cardNumber: "", expiry: "", cvv: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  const alreadyAdmin = user.role === "admin";

  const formatCardNumber = (value) =>
    value
      .replace(/\D/g, "")
      .slice(0, 16)
      .replace(/(\d{4})(?=\d)/g, "$1 ");

  const formatExpiry = (value) => {
    const digits = value.replace(/\D/g, "").slice(0, 4);
    return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
  };

  const pay = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await api("/api/billing/upgrade", {
        method: "POST",
        body: { plan, ...card },
      });
      setUser(res.user);
      setSuccess(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (success) {
    return (
      <div className="auth-page">
        <div className="card auth-card">
          <h1>🎉 Upgrade complete</h1>
          <p>{success}</p>
          <p className="muted">The corresponding dashboard cards are now unlocked.</p>
          <button className="btn btn-primary" onClick={() => navigate("/dashboard")}>
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h1>Upgrade your role</h1>
      <p className="muted">
        Current role: <strong>{user.role}</strong>. Pick a plan and pay with the dummy checkout —
        no real money involved. Use card <code>4242 4242 4242 4242</code> (any future expiry, any
        CVV). Card <code>4000 0000 0000 0002</code> always declines, to demo failures.
      </p>

      {alreadyAdmin && (
        <div className="alert alert-info">
          You already have <strong>admin</strong> — the highest role. Nothing to upgrade.{" "}
          <Link to="/dashboard">Back to Dashboard</Link>
        </div>
      )}

      {!alreadyAdmin && (
        <>
          <div className="plan-grid">
            {PLANS.map((p) => {
              const isCurrent = user.role === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={isCurrent}
                  className={`plan-card ${plan === p.id ? "plan-selected" : ""}`}
                  onClick={() => setPlan(p.id)}
                >
                  <div className="feature-icon">{p.icon}</div>
                  <h3>{p.name}</h3>
                  <div className="plan-price">
                    ${p.price}
                    <span className="muted small"> one-time (fake)</span>
                  </div>
                  <ul>
                    {p.perks.map((perk) => (
                      <li key={perk}>{perk}</li>
                    ))}
                  </ul>
                  {isCurrent && <span className="badge badge-editor">current plan</span>}
                </button>
              );
            })}
          </div>

          {plan && (
            <section className="card checkout-card">
              <h2>
                Checkout — {PLANS.find((p) => p.id === plan).name} ($
                {PLANS.find((p) => p.id === plan).price})
              </h2>
              {error && <div className="alert alert-error">{error}</div>}
              <form onSubmit={pay} className="form">
                <label>
                  Cardholder name
                  <input
                    value={card.cardName}
                    onChange={(e) => setCard({ ...card, cardName: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Card number
                  <input
                    placeholder="4242 4242 4242 4242"
                    value={card.cardNumber}
                    onChange={(e) =>
                      setCard({ ...card, cardNumber: formatCardNumber(e.target.value) })
                    }
                    required
                  />
                </label>
                <div className="field-row">
                  <label>
                    Expiry (MM/YY)
                    <input
                      placeholder="12/28"
                      value={card.expiry}
                      onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })}
                      required
                    />
                  </label>
                  <label>
                    CVV
                    <input
                      placeholder="123"
                      value={card.cvv}
                      maxLength={3}
                      onChange={(e) =>
                        setCard({ ...card, cvv: e.target.value.replace(/\D/g, "") })
                      }
                      required
                    />
                  </label>
                </div>
                <button className="btn btn-primary" disabled={busy}>
                  {busy ? "Processing…" : `Pay $${PLANS.find((p) => p.id === plan).price} (dummy)`}
                </button>
              </form>
            </section>
          )}
        </>
      )}
      <Link to="/dashboard" className="muted">← Back to Dashboard</Link>
    </div>
  );
}
