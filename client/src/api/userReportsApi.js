// TODO: replace with real API call (GET /users/ filtered by createdAt, or the dedicated report endpoint), mapping the response into this normalized shape.
// When connecting the real API, confirm `createdAt` is returned. If it is not, this report cannot be built honestly and the backend needs to add it.

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const FORCE_ERROR = false;
const ERROR_FILTER = { type: 'monthly', month: 9, year: 2026 };
const FORCE_FORBIDDEN = false;

const NAMES = [
  'W. A. S. Perera', 'K. M. D. Silva', 'A. P. Fernando', 'R. T. Jayasinghe',
  'S. L. Bandara', 'N. D. Karunaratne', 'P. R. Wickramasinghe', 'M. A. Rajapaksha',
  'D. S. Weerasinghe', 'T. K. Gunasekara', 'H. M. Abeysekara', 'C. V. Madushanka',
];

function isBeforeDataStart(year) { return year < 2026; }
function seededRandom(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function daysInMonth(year, month) { return new Date(year, month, 0).getDate(); }
function monthKey(year, month) { return year * 100 + (month || 0); }
function pad2(n) { return String(n).padStart(2, '0'); }

function buildUser(i, year, month, rng, startOffset) {
  const name = NAMES[i % NAMES.length] + (i >= NAMES.length ? ` ${i + 1}` : '');
  const usernameBase = name.toLowerCase().replace(/[^a-z]/g, '').slice(0, 10) || 'user';
  const username = `${usernameBase}${startOffset + i + 1}`;
  const nicNumber = String(199000000000 + ((startOffset + i) * 137) % 1000000000).slice(0, 12).padStart(12, '0');
  const contactNumber = '077' + String(1000000 + Math.floor(rng() * 8999999)).padStart(7, '0');
  const email = rng() > 0.4 ? `${username}@vet.gov.lk` : null;
  const role = i % 7 === 0 ? 'Admin' : 'Technician';
  const hh = pad2(Math.floor(rng() * 24));
  const mm = pad2(Math.floor(rng() * 60));
  const dd = pad2(Math.floor(rng() * daysInMonth(year, month)) + 1);
  const mmStr = pad2(month);
  const createdAt = `${year}-${mmStr}-${dd}T${hh}:${mm}:00Z`;
  return {
    id: `u-${String(startOffset + i + 1).padStart(3, '0')}`,
    name,
    username,
    nicNumber,
    contactNumber,
    email,
    role,
    createdAt,
  };
}

function derive(users, period, timeSeries) {
  const byRole = [
    { role: 'Technician', count: users.filter((u) => u.role === 'Technician').length },
    { role: 'Admin', count: users.filter((u) => u.role === 'Admin').length },
  ];
  return {
    period,
    totalUsers: users.length,
    timeSeries,
    byRole,
    users,
  };
}

function generateMonthly(year, month) {
  const rng = seededRandom(monthKey(year, month) * 97 + 13);
  const days = daysInMonth(year, month);
  const total = 8 + Math.floor(rng() * 18);
  const startOffset = (year * 1000 + month * 100) % 5000;
  const users = [];
  for (let i = 0; i < total; i++) {
    users.push(buildUser(i, year, month, rng, startOffset));
  }
  users.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const perDay = new Array(days).fill(0);
  users.forEach((u) => { const d = new Date(u.createdAt).getUTCDate(); if (d >= 1 && d <= days) perDay[d - 1] += 1; });
  const timeSeries = perDay.map((c, i) => ({ label: String(i + 1), count: c }));
  return derive(users, { type: 'monthly', month, year }, timeSeries);
}

function generateYearly(year) {
  const rng = seededRandom(year * 997 + 7);
  const monthlyCounts = [];
  for (let m = 1; m <= 12; m++) {
    monthlyCounts.push(5 + Math.floor(seededRandom(year * 100 + m)() * 12));
  }
  const startOffset = (year * 1000) % 5000;
  const users = [];
  let idx = 0;
  for (let m = 1; m <= 12; m++) {
    const c = monthlyCounts[m - 1];
    for (let j = 0; j < c; j++) {
      const subRng = seededRandom(year * 1000 + m * 31 + j);
      const name = NAMES[(idx + j) % NAMES.length] + (idx + j >= NAMES.length ? ` ${idx + j + 1}` : '');
      const usernameBase = name.toLowerCase().replace(/[^a-z]/g, '').slice(0, 10) || 'user';
      const username = `${usernameBase}${startOffset + idx + j + 1}`;
      const nicNumber = String(199000000000 + ((startOffset + idx + j) * 137) % 1000000000).slice(0, 12).padStart(12, '0');
      const contactNumber = '077' + String(1000000 + Math.floor(subRng() * 8999999)).padStart(7, '0');
      const email = subRng() > 0.4 ? `${username}@vet.gov.lk` : null;
      const role = (idx + j) % 7 === 0 ? 'Admin' : 'Technician';
      const day = 1 + Math.floor(subRng() * daysInMonth(year, m));
      const hh = pad2(Math.floor(subRng() * 24));
      const mm = pad2(Math.floor(subRng() * 60));
      const createdAt = `${year}-${pad2(m)}-${pad2(day)}T${hh}:${mm}:00Z`;
      users.push({
        id: `u-${String(startOffset + idx + j + 1).padStart(3, '0')}`,
        name,
        username,
        nicNumber,
        contactNumber,
        email,
        role,
        createdAt,
      });
    }
    idx += c;
  }
  users.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const timeSeries = monthlyCounts.map((c, i) => ({ label: MONTHS_SHORT[i], count: c }));
  return derive(users, { type: 'yearly', month: null, year }, timeSeries);
}

export async function getUserRegistrationReport({ type, month, year }) {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (FORCE_FORBIDDEN) {
    throw { status: 403, message: 'You are not allowed to view this report.' };
  }
  if (FORCE_ERROR || (type === ERROR_FILTER.type && month === ERROR_FILTER.month && year === ERROR_FILTER.year)) {
    throw { status: 500, message: 'Failed to load the user registration report. Please try again.' };
  }
  if (isBeforeDataStart(year)) {
    const emptySeries = type === 'monthly'
      ? Array.from({ length: daysInMonth(year, month) }, (_, i) => ({ label: String(i + 1), count: 0 }))
      : MONTHS_SHORT.map((l) => ({ label: l, count: 0 }));
    return {
      period: { type, month: type === 'monthly' ? month : null, year },
      totalUsers: 0,
      timeSeries: emptySeries,
      byRole: [{ role: 'Technician', count: 0 }, { role: 'Admin', count: 0 }],
      users: [],
    };
  }
  if (type === 'yearly') return generateYearly(year);
  return generateMonthly(year, month);
}
