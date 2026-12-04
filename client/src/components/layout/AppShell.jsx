import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { MODULES } from '../../config/modules';
import './AppShell.css';

export default function AppShell({ children, user, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const adminName = user?.name || 'Admin';
  const toggleMenu = () => setMenuOpen((prev) => !prev);
  const closeMenu = () => setMenuOpen(false);

  // Same list and role filter as the Dashboard's module cards.
  const menuModules = MODULES.filter((m) => !m.adminOnly || user?.role === 'Admin');

  // A module is current when the route is its path or below it — so Reports
  // (/reports) stays highlighted on every /reports/... page.
  const isActivePath = (path) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  const handleModuleClick = (path) => {
    closeMenu();
    navigate(path);
  };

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
            {/* <span className="app-shell__system-name">Livestock Data Management System</span> */}

            <button
              type="button"
              className="app-shell__system-name"
              onClick={() => { closeMenu(); navigate('/dashboard'); }}
              aria-label="Go to home"
            >
              Livestock Data Management System
            </button>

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
        <nav className="app-shell__mobile-nav app-shell__mobile-nav--modules" aria-label="Navigation">
          <span className="app-shell__mobile-admin-name">{adminName}</span>
          <ul className="app-shell__mobile-modules">
            {/* Fixed Dashboard item — every role. Deliberately not in MODULES,
                which also builds the Dashboard's own card grid. */}
            <li>
              <button
                type="button"
                className={`app-shell__mobile-module-btn ${location.pathname === '/dashboard' ? 'app-shell__mobile-module-btn--active' : ''}`}
                onClick={() => handleModuleClick('/dashboard')}
                aria-current={location.pathname === '/dashboard' ? 'page' : undefined}
              >
                <span className="app-shell__mobile-module-icon">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="3" width="7" height="7" rx="1" />
                    <rect x="14" y="3" width="7" height="7" rx="1" />
                    <rect x="3" y="14" width="7" height="7" rx="1" />
                    <rect x="14" y="14" width="7" height="7" rx="1" />
                  </svg>
                </span>
                <span className="app-shell__mobile-module-title">Dashboard</span>
              </button>
            </li>
            {menuModules.map((module) => {
              const active = isActivePath(module.path);
              return (
                <li key={module.id}>
                  <button
                    type="button"
                    className={`app-shell__mobile-module-btn ${active ? 'app-shell__mobile-module-btn--active' : ''}`}
                    onClick={() => handleModuleClick(module.path)}
                    aria-current={active ? 'page' : undefined}
                  >
                    <span className="app-shell__mobile-module-icon">{module.icon}</span>
                    <span className="app-shell__mobile-module-title">{module.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="app-shell__mobile-logout-wrap">
            <button className="app-shell__mobile-logout-btn" onClick={handleLogout}>
              Log out
            </button>
          </div>
        </nav>
      )}
      <main className="app-shell__main">{children}</main>
    </div>
  );
}