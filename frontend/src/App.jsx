import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import Navbar from "./components/Navbar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Signup from "./pages/Signup.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Profile from "./pages/Profile.jsx";
import FeaturePage from "./pages/FeaturePage.jsx";
import Team from "./pages/Team.jsx";
import Upgrade from "./pages/Upgrade.jsx";
import AcceptInvite from "./pages/AcceptInvite.jsx";
import Unauthorized from "./pages/Unauthorized.jsx";

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return <div className="center-page">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Navigate to={user ? "/dashboard" : "/login"} />} />
          <Route path="/signup" element={user ? <Navigate to="/dashboard" /> : <Signup />} />
          <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
          <Route path="/accept-invite/:token" element={<AcceptInvite />} />
          <Route path="/unauthorized" element={<Unauthorized />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          <Route element={<ProtectedRoute roles={["editor", "admin"]} />}>
            <Route
              path="/editor"
              element={<FeaturePage title="Editor Panel" endpoint="/api/protected/editor" />}
            />
          </Route>

          <Route element={<ProtectedRoute roles={["admin"]} />}>
            <Route
              path="/admin"
              element={<FeaturePage title="Admin Panel" endpoint="/api/protected/admin" />}
            />
          </Route>

          <Route element={<ProtectedRoute permission="view-reports" />}>
            <Route
              path="/reports"
              element={<FeaturePage title="Reports" endpoint="/api/protected/reports" />}
            />
          </Route>

          <Route element={<ProtectedRoute permission="manage-tasks" />}>
            <Route
              path="/tasks"
              element={<FeaturePage title="Tasks" endpoint="/api/protected/tasks" />}
            />
          </Route>

          <Route element={<ProtectedRoute permission="billing" />}>
            <Route
              path="/billing"
              element={<FeaturePage title="Billing" endpoint="/api/protected/billing" />}
            />
          </Route>

          <Route element={<ProtectedRoute ownerOnly />}>
            <Route path="/team" element={<Team />} />
            <Route path="/upgrade" element={<Upgrade />} />
          </Route>

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  );
}
