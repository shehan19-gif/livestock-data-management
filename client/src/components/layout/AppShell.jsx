import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './AppShell.css';

export default function AppShell({ children, user, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const adminName = user?.name || 'Admin';
  const toggleMenu = () => setMenuOpen((prev) => !prev);
  const closeMenu = () => setMenuOpen(false);

  const handleLogout = async () => {
    closeMenu();
    try {
      // App.jsx owns the session state and performs the API logout there.
      // Awaiting it means we only navigate once `user` has been cleared —
      // otherwise /login would immediately bounce back to /dashboard.
      if (onLogout) await onLogout();
    } finally {
      // Always leave the page, even if the logout request failed.
      navigate('/login');
    }
  };

  return (
    <div className="app-shell">
      <header className="app-shell__topbar">
        <div className="app-shell__topbar-inner">
          <div className="app-shell__brand">
            <button
              className="app-shell__hamburger"
              onClick={toggleMenu}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
            >
              <span className={`app-shell__hamburger-line ${menuOpen ? 'app-shell__hamburger-line--open' : ''}`} />
              <span className={`app-shell__hamburger-line ${menuOpen ? 'app-shell__hamburger-line--open' : ''}`} />
              <span className={`app-shell__hamburger-line ${menuOpen ? 'app-shell__hamburger-line--open' : ''}`} />
            </button>
            <span className="app-shell__system-name">Livestock Data Management System</span>
          </div>
          <nav className={`app-shell__nav ${menuOpen ? 'app-shell__nav--open' : ''}`}>
            <span className="app-shell__admin-name">{adminName}</span>
            <button className="app-shell__logout-btn" onClick={handleLogout}>
              Log out
            </button>
          </nav>
        </div>
      </header>
      {menuOpen && (
        <div
          className="app-shell__overlay"
          onClick={closeMenu}
          aria-hidden="true"
        />
      )}
      {menuOpen && (
        <nav className="app-shell__mobile-nav" aria-label="Navigation">
          <span className="app-shell__mobile-admin-name">{adminName}</span>
          <button className="app-shell__mobile-logout-btn" onClick={handleLogout}>
            Log out
          </button>
        </nav>
      )}
      <main className="app-shell__main">{children}</main>
    </div>
  );
}