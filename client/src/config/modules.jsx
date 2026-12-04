import React from 'react';

/**
 * Shared module list — the single source for the Dashboard's module cards and
 * the mobile side menu in AppShell, so both always stay in sync. Moved
 * unchanged from DashboardPage.jsx. Consumers filter it by role with
 * `!m.adminOnly || user?.role === 'Admin'`.
 */

export const ICON_PROPS = {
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
export const MODULES = [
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
