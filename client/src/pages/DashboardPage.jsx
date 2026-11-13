import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import ModuleCard from '../components/ui/ModuleCard';
import ActivityListItem from '../components/ui/ActivityListItem';
import Alert from '../components/ui/Alert';
import './DashboardPage.css';

/**
 * DashboardPage — the authenticated landing page for Officers and Admins.
 *
 * Role visibility is implemented as a single filter over the static MODULES
 * list (adminOnly entries are hidden for Officers) — no per-card conditionals.
 * Dashboard stats + recent activity are fetched once on mount (useEffect)
 * into state, with a `loading` boolean driving skeleton placeholders.
 */

const ICON_PROPS = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

/**
 * Static module list — does not change at runtime, so it lives outside the
 * component and is only filtered by user.role. Icons use the same stroke-icon
 * family as Alert.jsx / the login illustration.
 */
const MODULES = [
  {
    id: 'farm-registration',
    title: 'Farm Registration',
    description: 'Register owners',
    path: '/farms/new',
    adminOnly: false,
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V21h14V9.5" />
        <path d="M9 21v-6h6v6" />
      </svg>
    ),
  },
  {
    id: 'records',
    title: 'Animal Registration',
    description: 'Search owners and register animals',
    path: '/animals/new',
    adminOnly: false,
    icon: (
      <svg {...ICON_PROPS}>
        <circle cx="11" cy="11" r="7" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    ),
  },
  {
    id: 'ai-activity',
    title: 'AI Activity',
    description: 'Record artificial insemination activity, dates and results.',
    // Opens the Record AI Activity page (the built AI Activity action).
    path: '/ai-activity/new',
    adminOnly: false,
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />
      </svg>
    ),
  },
  {
    id: 'breeding-health',
    title: 'Breeding & Health Records',
    description: 'Pregnancy tests, births, and health issues.',
    path: '/breeding-health',
    adminOnly: false,
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        <polyline points="7 12.5 9.5 12.5 11 9.5 13 15 14.5 12.5 17 12.5" />
      </svg>
    ),
  },
  {
    id: 'milk-production',
    title: 'Milk Production',
    description: 'Record milk production and calculate totals.',
    path: '/milk-production',
    adminOnly: false,
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M9 3h6v2h1.5V9l2 3v7.5a2.5 2.5 0 0 1-2.5 2.5H8a2.5 2.5 0 0 1-2.5-2.5V12l2-3V5H9z" />
        <line x1="7" y1="14" x2="17" y2="14" />
      </svg>
    ),
  },
  {
    id: 'reports',
    title: 'Reports',
    description: 'Generated reports and summaries.',
    path: '/reports',
    adminOnly: false,
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
  },
  {
    id: 'user-management',
    title: 'User Management',
    description: 'Manage user accounts and assign roles.',
    // Opens the user list/overview page; "Add Technician" inside it links to
    // the Register Officer page (/admin/users/new).
    path: '/admin/users',
    adminOnly: true,
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    id: 'manage-farms',
    title: 'Manage Farms',
    description: 'Find a farm, correct its details, and save.',
    path: '/farms/manage',
    adminOnly: false,
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M3 3h18v2H3V3z" />
        <path d="M3 19h18v-2H3v2z" />
        <path d="M7 7h10v10H7V7z" />
      </svg>
    ),
  },
  {
    id: 'manage-animals',
    title: 'Manage Animals',
    description: 'Find an animal, correct its details, and save.',
    path: '/animals/manage',
    adminOnly: false,
    icon: (
      <svg {...ICON_PROPS}>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
      </svg>
    ),
  },
];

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
