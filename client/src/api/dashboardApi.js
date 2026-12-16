import { listFarms } from './farmersEditApi';
import { listAnimals } from './animalsEditApi';
import { listAiRecords } from './aiApi';
import { getUsers } from './usersApi';
import { reportRequest } from './reportClient';

/*
 * Dashboard data built from the real API (no dashboard endpoint exists).
 *
 * Every source is fetched in parallel with Promise.allSettled; a source that
 * fails (e.g. 403 for a role that may not use it) is skipped and the card falls
 * back as documented below. The page's error banner is used only when every
 * source failed. A 401 from any source sends the user to the login page.
 *
 * Returns { stats: [{ id, label, value, trend }], recentActivity: [{ id, action, actor, time }] }.
 * Nothing is cached: every call fetches again.
 */

const COLOMBO_OFFSET_MS = 330 * 60 * 1000; // UTC+05:30
const DAY_MS = 24 * 60 * 60 * 1000;
const UPDATE_GAP_MS = 60 * 1000;
const MAX_ACTIVITY = 6;

// ── Time helpers (Asia/Colombo) ──

function toTime(value) {
  if (!value) return null;
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : t;
}

function colomboParts(ms) {
  const d = new Date(ms + COLOMBO_OFFSET_MS);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}

function colomboDayIndex(ms) {
  return Math.floor((ms + COLOMBO_OFFSET_MS) / DAY_MS);
}

function isInMonth(value, period) {
  const t = toTime(value);
  if (t === null) return false;
  const p = colomboParts(t);
  return p.year === period.year && p.month === period.month;
}

function relativeTime(ms, now) {
  const diff = now - ms;
  if (diff >= 0 && diff < 60 * 1000) return 'Just now';
  if (diff >= 0 && diff < 60 * 60 * 1000) {
    const n = Math.floor(diff / (60 * 1000));
    return n === 1 ? '1 minute ago' : `${n} minutes ago`;
  }
  if (diff >= 0 && diff < DAY_MS) {
    const n = Math.floor(diff / (60 * 60 * 1000));
    return n === 1 ? '1 hour ago' : `${n} hours ago`;
  }
  const days = colomboDayIndex(now) - colomboDayIndex(ms);
  if (days === 1) return 'Yesterday';
  if (days >= 2 && days <= 6) return `${days} days ago`;
  return new Date(ms).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Colombo',
  });
}

// ── Data helpers ──

function listOf(body) {
  return Array.isArray(body?.data) ? body.data : [];
}

function reportTotal(body) {
  if (typeof body?.totalRecords === 'number') return body.totalRecords;
  return Array.isArray(body?.data) ? body.data.length : 0;
}

function monthlyReport(name, period) {
  const qs = new URLSearchParams({ period: 'monthly', month: period.month, year: period.year });
  return reportRequest(`/reports/${name}?${qs}`);
}

function text(value) {
  return value === undefined || value === null ? '' : String(value).trim();
}

function usernameOf(ref) {
  return ref && typeof ref === 'object' && text(ref.username) ? text(ref.username) : '—';
}

function formatCount(n) {
  return n.toLocaleString('en-US');
}

// ── Recent activity ──

function farmEvents(farms) {
  const events = [];
  farms.forEach((f) => {
    const name = text(f.farmerName);
    const district = text(f.district);
    const actor = usernameOf(f.technicianId);
    const created = toTime(f.createdAt);
    const updated = toTime(f.updatedAt);
    if (created !== null) {
      let action = 'Farm registered';
      if (name) action += ` — ${name}${district ? ` (${district})` : ''}`;
      events.push({ id: `farm-registered-${f._id}`, action, actor, at: created });
    }
    if (updated !== null && created !== null && updated - created > UPDATE_GAP_MS) {
      events.push({
        id: `farm-updated-${f._id}`,
        action: name ? `Farm record updated — ${name}` : 'Farm record updated',
        actor,
        at: updated,
      });
    }
  });
  return events;
}

function animalEvents(animals) {
  const events = [];
  animals.forEach((a) => {
    const earMark = text(a.earMark);
    const actor = usernameOf(a.technicianId);
    const created = toTime(a.createdAt);
    const updated = toTime(a.updatedAt);
    if (created !== null) {
      events.push({
        id: `animal-registered-${a._id}`,
        action: earMark ? `Animal registered — Ear mark ${earMark}` : 'Animal registered',
        actor,
        at: created,
      });
    }
    if (updated !== null && created !== null && updated - created > UPDATE_GAP_MS) {
      events.push({
        id: `animal-updated-${a._id}`,
        action: earMark ? `Animal record updated — Ear mark ${earMark}` : 'Animal record updated',
        actor,
        at: updated,
      });
    }
  });
  return events;
}

function aiEvents(records) {
  const events = [];
  records.forEach((r) => {
    const at = toTime(r.aiDate) ?? toTime(r.createdAt);
    if (at === null) return;
    const earMark = r.animalId && typeof r.animalId === 'object' ? text(r.animalId.earMark) : '';
    events.push({
      id: `ai-recorded-${r._id}`,
      action: earMark ? `AI activity recorded for Animal ${earMark}` : 'AI activity recorded',
      actor: usernameOf(r.technicianId),
      at,
    });
  });
  return events;
}

function userEvents(users) {
  const events = [];
  users.forEach((u) => {
    const at = toTime(u.createdAt);
    if (at === null) return;
    const username = text(u.username);
    events.push({
      id: `user-created-${u._id ?? u.id}`,
      action: username ? `New officer account created — ${username}` : 'New officer account created',
      actor: text(u.role) || '—',
      at,
    });
  });
  return events;
}

// ── Public entry point ──

export async function fetchDashboardData(user) {
  const now = Date.now();
  const thisMonth = colomboParts(now);
  const lastMonth =
    thisMonth.month === 1
      ? { year: thisMonth.year - 1, month: 12 }
      : { year: thisMonth.year, month: thisMonth.month - 1 };

  const [farmsRes, animalsRes, aiRes, usersRes, animalReportRes, aiReportRes, aiLastReportRes] =
    await Promise.allSettled([
      listFarms(),
      listAnimals(),
      listAiRecords(),
      getUsers(),
      monthlyReport('animals', thisMonth),
      monthlyReport('ai', thisMonth),
      monthlyReport('ai', lastMonth),
    ]);

  const results = [farmsRes, animalsRes, aiRes, usersRes, animalReportRes, aiReportRes, aiLastReportRes];
  const failures = results.filter((r) => r.status === 'rejected').map((r) => r.reason);

  if (failures.some((err) => err?.status === 401)) {
    window.location.assign('/login');
    return new Promise(() => {}); // the page is being replaced; never settle
  }

  if (failures.length === results.length) {
    throw new Error(failures[0]?.message || 'Unable to load dashboard data. Please try again later.');
  }

  const ok = (res) => res.status === 'fulfilled';

  // 1. Registered Farms
  const farms = ok(farmsRes) ? listOf(farmsRes.value) : [];
  const farmsCard = ok(farmsRes)
    ? {
        value: formatCount(farms.length),
        trend: `+${farms.filter((f) => isInMonth(f.createdAt, thisMonth)).length} this month`,
      }
    : { value: '—', trend: 'Not available' };

  // 2. Registered Animals (Admin gets 403 on the list → monthly report total)
  const animals = ok(animalsRes) ? listOf(animalsRes.value) : [];
  let animalsCard;
  if (ok(animalsRes)) {
    animalsCard = {
      value: formatCount(animals.length),
      trend: `+${animals.filter((a) => isInMonth(a.createdAt, thisMonth)).length} this month`,
    };
  } else if (ok(animalReportRes)) {
    animalsCard = { value: '—', trend: `+${reportTotal(animalReportRes.value)} this month` };
  } else {
    animalsCard = { value: '—', trend: 'Not available' };
  }

  // 3. AI Activities This Month (monthly AI report, both roles)
  const aiCard = {
    value: ok(aiReportRes) ? formatCount(reportTotal(aiReportRes.value)) : '—',
    trend: ok(aiLastReportRes) ? `Last month: ${reportTotal(aiLastReportRes.value)}` : 'This month',
  };

  const stats = [
    { id: 'farms', label: 'Registered Farms', ...farmsCard },
    { id: 'animals', label: 'Registered Animals', ...animalsCard },
    { id: 'ai', label: 'AI Activities This Month', ...aiCard },
    // No follow-up data exists in the backend yet.
    { id: 'followups', label: 'Pending Follow-ups', value: '—', trend: 'Not available yet' },
  ];

  // Recent activity — real records only, newest first. The users list is Admin only.
  const events = [
    ...farmEvents(farms),
    ...animalEvents(animals),
    ...(ok(aiRes) ? aiEvents(listOf(aiRes.value)) : []),
    ...(ok(usersRes) && user?.role === 'Admin' ? userEvents(listOf(usersRes.value)) : []),
  ];
  events.sort((a, b) => b.at - a.at);

  const recentActivity = events.slice(0, MAX_ACTIVITY).map((e) => ({
    id: e.id,
    action: e.action,
    actor: e.actor,
    time: relativeTime(e.at, now),
  }));

  return { stats, recentActivity };
}
