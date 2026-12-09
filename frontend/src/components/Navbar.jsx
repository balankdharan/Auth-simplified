import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        Auth<span>Simplified</span>
      </Link>
      {user ? (
        <div className="nav-right">
          <span className="nav-user">
            {user.name}
            <span className={`badge ${user.accountType === "member" ? "badge-member" : `badge-${user.role}`}`}>
              {user.accountType === "member" ? "member" : user.role}
            </span>
          </span>
          {user.accountType === "owner" && (
            <span className="nav-account-id" title="Your Account ID (members use this to log in)">
              ID: {user.accountId}
            </span>
          )}
          <Link to="/profile" className="btn btn-ghost">Profile</Link>
          <button className="btn btn-ghost" onClick={handleLogout}>
            Log out
          </button>
        </div>
      ) : (
        <div className="nav-right">
          <Link to="/login" className="btn btn-ghost">Log in</Link>
          <Link to="/signup" className="btn btn-primary">Sign up</Link>
        </div>
      )}
    </nav>
  );
}
