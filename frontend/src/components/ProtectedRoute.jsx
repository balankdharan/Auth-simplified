import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { canAccess } from "../access.js";
import Unauthorized from "../pages/Unauthorized.jsx";

// Not logged in → go to login. Logged in but not allowed → render the
// Unauthorized page in place (no silent redirect), matching the backend 403.
export default function ProtectedRoute({ roles, permission, ownerOnly }) {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;
  if (!canAccess(user, { roles, permission, ownerOnly })) {
    return <Unauthorized requirement={{ roles, permission, ownerOnly }} />;
  }
  return <Outlet />;
}
