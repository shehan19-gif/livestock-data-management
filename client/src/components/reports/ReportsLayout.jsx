import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import '../ui/Button.css';
import './ReportsLayout.css';

const SECTIONS = [
  { id: 'farms', label: 'Farm Registration', path: '/reports/farms', ready: true },
  { id: 'animals', label: 'Animal Registration', path: '/reports/animals', ready: true },
  { id: 'ai', label: 'AI Activity', path: '/reports/ai', ready: true },
];

export default function ReportsLayout({ children, user }) {
  const tabs = [...SECTIONS];
  if (user && user.role === 'Admin') {
    tabs.push({ id: 'users', label: 'User Registration', path: '/reports/users', ready: true });
  }
  return (
    <div className="reports">
      <div className="reports__container">
        <div className="reports__header">
        <h2 className="reports__heading">Reports</h2>
          <Link to="/dashboard" className="btn btn--secondary reports__dashboard-btn">
            <span aria-hidden="true">&larr;</span> Dashboard
          </Link>
        </div>
        <nav className="reports__tabs" aria-label="Report sections">
          {tabs.map((s) => (
            <NavLink
              key={s.id}
              to={s.path}
              replace
              className={({ isActive }) => `reports__tab${isActive ? ' reports__tab--active' : ''}`}
            >
              {s.label}
              {!s.ready && <span className="reports__tab-badge">Coming soon</span>}
            </NavLink>
          ))}
        </nav>
        <div className="reports__content">{children}</div>
      </div>
    </div>
  );
}
