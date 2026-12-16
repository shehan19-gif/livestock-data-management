import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import RegisterOfficerPage from "./pages/admin/RegisterOfficerPage";
import UserManagementPage from "./pages/admin/UserManagementPage";
import UserDetailPage from "./pages/admin/UserDetailPage";
import PasswordResetRequestPage from "./pages/admin/PasswordResetRequestPage";
import ManageFarmsPage from "./pages/manage/ManageFarmsPage";
import FarmEditPage from "./pages/manage/FarmEditPage";
import ManageAnimalsPage from "./pages/manage/ManageAnimalsPage";
import AnimalEditPage from "./pages/manage/AnimalEditPage";
import AppShell from "./components/layout/AppShell";
import AuthLayout from "./components/layout/AuthLayout";
import DashboardPage from "./pages/DashboardPage";
import FarmRegistrationPage from "./pages/FarmRegistrationPage";
import AnimalRegistrationPage from "./pages/AnimalRegistrationPage";
import AIActivityPage from "./pages/AIActivityPage";
import FarmReportPage from "./pages/reports/FarmReportPage";
import AnimalReportPage from "./pages/reports/AnimalReportPage";
import AiReportPage from "./pages/reports/AiReportPage";
import UserRegistrationReportPage from "./pages/reports/UserRegistrationReportPage";
import ReportPlaceholderPage from "./pages/reports/ReportPlaceholderPage";
import * as authApi from "./api/authApi";
import "./theme.css";

// Role names returned by the backend are `'Admin'` and `'Technician'` —
// exact, case-sensitive. All role checks must use those values.

// Protected route component for authenticated users
function ProtectedRoute({ children, user }) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

// Protected route component for Admin role
function AdminRoute({ children, user }) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== "Admin") {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function AdminLayout({ children, user, onLogout }) {
  return (
    <AppShell user={user} onLogout={onLogout}>
      {children}
    </AppShell>
  );
}

// Shared by login and session restore
const toSessionUser = (userData) => ({
  id: userData.id,
  username: userData.username,
  name: userData.name || userData.username || "User",
  role: userData.role,
  employeeId:
    userData.employeeId || userData.employeeID || userData.username || "",
});

export default function App() {
  // In-memory session only. The API sets httpOnly cookies on login, but it has
  // no "get current user" / "me" endpoint, so this state cannot be rebuilt
  // after a page refresh — the user has to sign in again. (Tracked separately;
  // do not paper over it by persisting the role in localStorage.)
  const [user, setUser] = React.useState(null);
  const [authLoading, setAuthLoading] = React.useState(true);

  React.useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await authApi.getMe();

        if (!cancelled && data?.user) setUser(toSessionUser(data.user));
      } catch (err) {
        if (cancelled) return;

        if (err.status !== 401) {
          console.error("Session check failed: ", err);
        }
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogin = (userData) => {
    setUser(toSessionUser(userData));
  };

  const handleLogout = async () => {
    try {
      // Clears the httpOnly cookies server-side. Session cookies are managed by
      // the browser, so there is no token to delete on the client.
      await authApi.logout();
    } catch (err) {
      // Best-effort server logout — clear the local session regardless so a
      // failed or timed-out request never traps the user on a page.
      console.error("Logout request failed:", err);
    } finally {
      setUser(null);
    }
  };

  if (authLoading) {
    return <div style={{ padding: 40, textAlign: "center" }}>Loading ...</div>;
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Public auth route — Redirects to /dashboard if already logged in */}
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <AuthLayout>
                <LoginPage onLogin={handleLogin} />
              </AuthLayout>
            )
          }
        />

        {/* Protected admin routes */}

        {/* User management — list/overview of all accounts (Admin only). This
            is the more common entry point, so the Dashboard's User Management
            card points here too. */}
        <Route
          path="/admin/users"
          element={
            <AdminRoute user={user}>
              <AdminLayout user={user} onLogout={handleLogout}>
                <UserManagementPage user={user} onLogout={handleLogout} />
              </AdminLayout>
            </AdminRoute>
          }
        />

        {/* Register a new Technician/Officer — the "add" flow. Static segment
            is ranked above the dynamic :id route by React Router, so it wins. */}
        <Route
          path="/admin/users/new"
          element={
            <AdminRoute user={user}>
              <AdminLayout user={user} onLogout={handleLogout}>
                <RegisterOfficerPage user={user} onLogout={handleLogout} />
              </AdminLayout>
            </AdminRoute>
          }
        />

        {/* Single account — detail/edit view (Admin only). */}
        <Route
          path="/admin/users/:id"
          element={
            <AdminRoute user={user}>
              <AdminLayout user={user} onLogout={handleLogout}>
                <UserDetailPage user={user} onLogout={handleLogout} />
              </AdminLayout>
            </AdminRoute>
          }
        />

        <Route
          path="/admin/users/:id/reset-password"
          element={
            <AdminRoute user={user}>
              <AdminLayout user={user} onLogout={handleLogout}>
                <PasswordResetRequestPage user={user} onLogout={handleLogout} />
              </AdminLayout>
            </AdminRoute>
          }
        />

        {/* Dashboard landing page — any authenticated user */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute user={user}>
              <AppShell user={user} onLogout={handleLogout}>
                <DashboardPage user={user} />
              </AppShell>
            </ProtectedRoute>
          }
        />

        {/* Farm registration — any authenticated user (Officer or Admin); the
            Animal Registration section lives inside this form now, so both the
            farm and its animals are registered in a single submission. */}
        <Route
          path="/farms/new"
          element={
            <ProtectedRoute user={user}>
              <AppShell user={user} onLogout={handleLogout}>
                <FarmRegistrationPage user={user} onLogout={handleLogout} />
              </AppShell>
            </ProtectedRoute>
          }
        />

        {/* Animal registration — any authenticated user (Officer or Admin).
            Registers ONE individually identified animal at a time against an
            already-registered farm; the aggregate herd counts stay in Farm
            Registration. Opened either from the dashboard module card (no farm
            context → lightweight farm lookup first) or from a farm's context
            (?farm=P-0001 / location.state), which skips the lookup. */}
        <Route
          path="/animals/new"
          element={
            <ProtectedRoute user={user}>
              <AppShell user={user} onLogout={handleLogout}>
                <AnimalRegistrationPage user={user} onLogout={handleLogout} />
              </AppShell>
            </ProtectedRoute>
          }
        />

        <Route
          path="/farms/manage"
          element={
            <ProtectedRoute user={user}>
              <AppShell user={user} onLogout={handleLogout}>
                <ManageFarmsPage user={user} onLogout={handleLogout} />
              </AppShell>
            </ProtectedRoute>
          }
        />

        <Route
          path="/farms/:id/edit"
          element={
            <ProtectedRoute user={user}>
              <AppShell user={user} onLogout={handleLogout}>
                <FarmEditPage user={user} onLogout={handleLogout} />
              </AppShell>
            </ProtectedRoute>
          }
        />

        <Route
          path="/animals/manage"
          element={
            <ProtectedRoute user={user}>
              <AppShell user={user} onLogout={handleLogout}>
                <ManageAnimalsPage user={user} onLogout={handleLogout} />
              </AppShell>
            </ProtectedRoute>
          }
        />

        <Route
          path="/animals/:id/edit"
          element={
            <ProtectedRoute user={user}>
              <AppShell user={user} onLogout={handleLogout}>
                <AnimalEditPage user={user} onLogout={handleLogout} />
              </AppShell>
            </ProtectedRoute>
          }
        />










        {/* AI Activity — any authenticated user (Officer or Admin). Records one
            artificial insemination event: the animal is looked up first, then
            the technician, AI date, certificate and PUNGAWA references, plus the
            animal's optional previous-birth record. */}
        <Route
          path="/ai-activity/new"
          element={
            <ProtectedRoute user={user}>
              <AppShell user={user} onLogout={handleLogout}>
                <AIActivityPage user={user} onLogout={handleLogout} />
              </AppShell>
            </ProtectedRoute>
          }
        />

        {/* Reports — any authenticated user. /reports redirects to farms;
            animals + ai are placeholders until their reports are built. */}
        <Route
          path="/reports"
          element={
            <ProtectedRoute user={user}>
              <AppShell user={user} onLogout={handleLogout}>
                <Navigate to="/reports/farms" replace />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports/farms"
          element={
            <ProtectedRoute user={user}>
              <AppShell user={user} onLogout={handleLogout}>
                <FarmReportPage user={user} />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports/animals"
          element={
            <ProtectedRoute user={user}>
              <AppShell user={user} onLogout={handleLogout}>
                <AnimalReportPage user={user} />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports/ai"
          element={
            <ProtectedRoute user={user}>
              <AppShell user={user} onLogout={handleLogout}>
                <AiReportPage user={user} />
              </AppShell>
            </ProtectedRoute>
          }
        />

        {/* User Registration report — Admin only. Backend already restricts the
            user endpoints to Admins; this route mirrors that with AdminRoute. */}
        <Route
          path="/reports/users"
          element={
            <AdminRoute user={user}>
              <AdminLayout user={user} onLogout={handleLogout}>
                <UserRegistrationReportPage user={user} />
              </AdminLayout>
            </AdminRoute>
          }
        />

        <Route
          path="/"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
