import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

// Generic protected page: calls its backend endpoint so the demo proves
// middleware enforcement, not just frontend gating.
export default function FeaturePage({ title, endpoint }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setData(null);
    setError("");
    api(endpoint)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [endpoint]);

  return (
    <div className="page">
      <h1>{title}</h1>
      {!data && !error && <p>Loading…</p>}
      {error && (
        <div className="alert alert-error">
          <strong>Blocked by the backend:</strong> {error}
        </div>
      )}
      {data && <div className="card">{data.message}</div>}
      <Link to="/dashboard" className="muted">← Back to Dashboard</Link>
    </div>
  );
}
