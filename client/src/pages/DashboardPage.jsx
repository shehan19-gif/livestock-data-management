import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import ModuleCard from '../components/ui/ModuleCard';
import ActivityListItem from '../components/ui/ActivityListItem';
import Alert from '../components/ui/Alert';
import { MODULES } from '../config/modules';
import './DashboardPage.css';

/**
 * DashboardPage — the authenticated landing page for Officers and Admins.
 *
 * Role visibility is implemented as a single filter over the static MODULES
 * list (adminOnly entries are hidden for Officers) — no per-card conditionals.
 * Dashboard stats + recent activity are fetched once on mount (useEffect)
 * into state, with a `loading` boolean driving skeleton placeholders.
 */

/**
 * Simulated dashboard data fetch — replace with a real API call
 * (e.g. fetch('/api/dashboard')) when the backend is available.
 */
function fetchDashboardData() {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        stats: [
          { id: 'farms', label: 'Registered Farms', value: '128', trend: '+12 this month' },
          { id: 'animals', label: 'Registered Animals', value: '1,204', trend: '+86 this month' },
          { id: 'ai', label: 'AI Activities This Month', value: '54', trend: '+8 this month' },
          { id: 'followups', label: 'Pending Follow-ups', value: '9', trend: 'Due this week' },
        ],
        recentActivity: [
          {
            id: 1,
            action: 'Owner registered — K. G. Jayasundara (Anuradhapura)',
            actor: 'Lakshan123',
            time: '2 hours ago',
          },
          {
            id: 2,
            action: 'AI activity recorded for Animal #204',
            actor: 'Dulanjana',
            time: '4 hours ago',
          },
          {
            id: 3,
            action: 'Milk production recorded for Farm P-0114',
            actor: 'Shehan',
            time: 'Yesterday',
          },
          {
            id: 4,
            action: 'Owner record updated — W. M. Fernando',
            actor: 'Charuka',
            time: 'Yesterday',
          },
          {
            id: 5,
            action: 'Pregnancy test recorded for Animal #189',
            actor: 'Lakshan123',
            time: '2 days ago',
          },
          {
            id: 6,
            action: 'New officer account created — G. H. Perera',
            actor: 'W. A. S. Perera',
            time: '3 days ago',
          },
        ],
      });
    }, 900);
  });
}
export default function DashboardPage({ user = { role: 'Technician' } }) {
  const navigate = useNavigate();

  const [stats, setStats] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Single role-based filter for the whole module grid — done once near the top.
  const visibleModules = useMemo(
    () => MODULES.filter((module) => !module.adminOnly || user.role === 'Admin'),
    [user.role]
  );

  const currentDate = useMemo(() => {
    const raw = new Date().toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError('');

    fetchDashboardData()
      .then((data) => {
        if (cancelled) return;
        setStats(data.stats);
        setRecentActivity(data.recentActivity);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Unable to load dashboard data. Please try again later.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleModuleClick = useCallback(
    (module) => () => navigate(module.path),
    [navigate]
  );

  return (
    <div className="dashboard">
      {/* ── Page header row ── */}
      <div className="dashboard__header">
        <div className="dashboard__heading-group">
          <h1 className="dashboard__title">Welcome, {user.name || 'Officer'}</h1>
          <p className="dashboard__date">{currentDate}</p>
        </div>

        {/* Global search — placeholder only; not wired to a backend search yet */}
        <div className="dashboard__search">
          <svg
            className="dashboard__search-icon"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            className="dashboard__search-input"
            type="search"
            placeholder="Search owners, animals, records…"
            aria-label="Search records across the system"
          />
        </div>
      </div>

      {/* Error banner — shell, nav and page header stay intact */}
      {error && (
        <Alert variant="error" className="dashboard__error">
          {error}
        </Alert>
      )}

      {/* ── Quick stats strip ── */}
      {!error && (
        <section className="dashboard__section" aria-label="Key statistics">
          <div className="dashboard__stats">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => <StatCard key={`skeleton-${i}`} loading />)
              : stats.map((s) => (
                  <StatCard key={s.id} label={s.label} value={s.value} trend={s.trend} />
                ))}
          </div>
        </section>
      )}

      {/* ── Module grid ── */}
      <section className="dashboard__section" aria-labelledby="dashboard-modules-title">
        <h2 id="dashboard-modules-title" className="dashboard__section-title">
          Modules
        </h2>
        <div className="dashboard__modules">
          {loading
            ? Array.from({ length: visibleModules.length }).map((_, i) => (
                <ModuleCard key={`skeleton-${i}`} loading />
              ))
            : visibleModules.map((module) => (
                <ModuleCard
                  key={module.id}
                  icon={module.icon}
                  title={module.title}
                  description={module.description}
                  onClick={handleModuleClick(module)}
                />
              ))}
        </div>
      </section>

      {/* ── Recent activity panel ── */}
      {!error && (
        <section className="dashboard__section" aria-labelledby="dashboard-activity-title">
          <h2 id="dashboard-activity-title" className="dashboard__section-title">
            Recent Activity
          </h2>
          <Card className="dashboard__activity-card">
            {loading ? (
              <ul className="dashboard__activity-list">
                {Array.from({ length: 5 }).map((_, i) => (
                  <ActivityListItem key={`skeleton-${i}`} loading />
                ))}
              </ul>
            ) : recentActivity.length === 0 ? (
              <p className="dashboard__empty">No recent activity yet.</p>
            ) : (
              <ul className="dashboard__activity-list">
                {recentActivity.map((item) => (
                  <ActivityListItem
                    key={item.id}
                    action={item.action}
                    actor={item.actor}
                    time={item.time}
                  />
                ))}
              </ul>
            )}
          </Card>
        </section>
      )}
    </div>
  );
}
