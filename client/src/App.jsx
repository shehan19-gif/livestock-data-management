import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import RegisterOfficerPage from './pages/admin/RegisterOfficerPage';
import AppShell from './components/layout/AppShell';
import AuthLayout from './components/layout/AuthLayout';
import DashboardPage from './pages/DashboardPage';
import './theme.css';

const API_BASE_URL = 'https://livestock-data-management.vercel.app';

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
  if (user.role !== 'admin') {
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

export default function App() {
  const [user, setUser] = React.useState(null);

  const handleLogin = (userData) => {
    setUser({
      id: userData.id,
      username: userData.username,
      name: userData.name || userData.username || 'User',
      role: (userData.role || 'officer').toLowerCase(),
    });
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE_URL}/api/auth/logout`, { method: 'POST' });
    } catch (err) {
      // Best-effort server logout — clear the local session regardless
    } finally {
      setUser(null);
    }
  };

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

        {/* Redirect root: authenticated users land on the dashboard */}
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