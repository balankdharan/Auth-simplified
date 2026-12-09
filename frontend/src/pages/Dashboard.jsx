import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { canAccess } from "../access.js";

const CARDS = [
  {
    to: "/profile",
    icon: "👤",
    title: "My Profile",
    desc: "Visible to every logged-in user and member.",
    gate: {},
  },
  {
    to: "/reports",
    icon: "📊",
    title: "Reports",
    desc: "Account analytics. Members need the view-reports permission.",
    gate: { permission: "view-reports" },
  },
  {
    to: "/tasks",
    icon: "✅",
    title: "Tasks",
    desc: "Task management. Members need the manage-tasks permission.",
    gate: { permission: "manage-tasks" },
  },
  {
    to: "/billing",
    icon: "💳",
    title: "Billing",
    desc: "Invoices & payment. Members need the billing permission.",
    gate: { permission: "billing" },
  },
  {
    to: "/editor",
    icon: "✏️",
    title: "Editor Panel",
    desc: "Content tools. Requires the editor or admin role.",
    gate: { roles: ["editor", "admin"] },
  },
  {
    to: "/admin",
    icon: "🛡️",
    title: "Admin Panel",
    desc: "Platform administration. Requires the admin role.",
    gate: { roles: ["admin"] },
  },
  {
    to: "/team",
    icon: "👥",
    title: "Team & Invitations",
    desc: "Invite members, assign permissions — AWS IAM style. Owners only.",
    gate: { ownerOnly: true },
  },
  {
    to: "/upgrade",
    icon: "⭐",
    title: "Upgrade Role",
    desc: "Become an editor or admin via a dummy payment. Owners only.",
    gate: { ownerOnly: true },
  },
];

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="page">
      <h1>Dashboard</h1>
      <p className="muted">
        {user.accountType === "member" ? (
          <>
            You're a <strong>member</strong> of {user.ownerInfo?.name || "an"} account (ID:{" "}
            {user.ownerInfo?.accountId}). Locked cards show what you haven't been granted — click
            one to see the access-denied handling.
          </>
        ) : (
          <>
            You're the <strong>owner</strong> of account <strong>{user.accountId}</strong> (role:{" "}
            {user.role}). Locked cards demo role-based denial — click one to see it.
          </>
        )}
      </p>
      <div className="card-grid">
        {CARDS.map((card) => {
          const allowed = canAccess(user, card.gate);
          return (
            <Link
              key={card.to}
              to={card.to}
              className={`feature-card ${allowed ? "" : "feature-card-locked"}`}
            >
              <div className="feature-icon">{card.icon}</div>
              <h3>
                {card.title} {!allowed && <span className="lock">🔒</span>}
              </h3>
              <p>{card.desc}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
