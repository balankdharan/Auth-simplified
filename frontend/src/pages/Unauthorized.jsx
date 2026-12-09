import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Unauthorized({ requirement }) {
  const { user } = useAuth();
  let detail = "";
  if (requirement?.roles) detail = `Requires role: ${requirement.roles.join(" or ")}.`;
  else if (requirement?.permission) detail = `Requires permission: ${requirement.permission}.`;
  else if (requirement?.ownerOnly) detail = "Only the account owner can access this.";

  return (
    <div className="center-page">
      <div className="card error-card">
        <h1>🚫 Access denied</h1>
        <p>You don't have permission to access this.</p>
        {detail && <p className="muted">{detail}</p>}
        {requirement?.roles && user?.accountType === "owner" && (
          <p>
            <Link to="/upgrade">Upgrade your role</Link> to unlock this page.
          </p>
        )}
        <Link to="/dashboard" className="btn btn-primary">
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
