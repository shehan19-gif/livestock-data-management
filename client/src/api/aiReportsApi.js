// TODO: replace with real API call to the AI activity report endpoints (monthly and
// yearly), mapping the response into this normalized shape.

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const FORCE_ERROR = false;
const ERROR_FILTER = { type: 'monthly', month: 12, year: 2026 };

const TECHNICIANS = ['T-001', 'T-002', 'T-003', 'T-004', 'T-005'];
const PUNGAWAS = ['PG-201', 'PG-202', 'PG-203', 'PG-204', 'PG-205'];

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
function pick(arr, rng) { return arr[Math.floor(rng() * arr.length)]; }
function pad2(n) { return String(n).padStart(2, '0'); }

function buildActivities(total, year, monthOrNull, rng, startOffset) {
  const activities = [];
  for (let i = 0; i < total; i++) {
    let m, day;
    if (monthOrNull) {
      m = monthOrNull;
      day = 1 + Math.floor(rng() * daysInMonth(year, m));
    } else {
      m = 1 + Math.floor(rng() * 12);
      day = 1 + Math.floor(rng() * daysInMonth(year, m));
    }
    const technicianId = pick(TECHNICIANS, rng);
    const pungawaNumber = pick(PUNGAWAS, rng);
    const animalIndex = (i * 13 + 7) % 40 + 1000;
    const farmerIndex = (i * 7 + 3) % 15 + 1;
    const animalId = 'EM-' + animalIndex;
    const farmerId = 'P-' + String(farmerIndex).padStart(4, '0');
    const officerName = 'Officer ' + ((i % 6) + 1);
    const cert = 'AI-' + String(startOffset + i + 1).padStart(4, '0');
    const aiDate = `${year}-${pad2(m)}-${pad2(day)}`;
    const hasPast = rng() > 0.45;
    let pastBirthDate = null;
    let pastBirthGender = null;
    if (hasPast) {
      const by = year - (1 + Math.floor(rng() * 3));
      const bm = 1 + Math.floor(rng() * 12);
      const bd = 1 + Math.floor(rng() * daysInMonth(by, bm));
      pastBirthDate = `${by}-${pad2(bm)}-${pad2(bd)}`;
      pastBirthGender = rng() > 0.5 ? 'female' : 'male';
    }
    const hh = pad2(Math.floor(rng() * 24));
    const mm = pad2(Math.floor(rng() * 60));
    const recordedAt = `${aiDate}T${hh}:${mm}:00Z`;
    activities.push({
      certificateNumber: cert,
      animalId,
      farmerId,
      technicianId,
      officerName,
      pungawaNumber,
      aiDate,
      pastBirthDate,
      pastBirthGender,
      recordedAt,
    });
  }
  activities.sort((a, b) => a.aiDate.localeCompare(b.aiDate) || a.certificateNumber.localeCompare(b.certificateNumber));
  return activities;
}

function derive(activities, period, timeSeries) {
  const byTechnicianMap = {};
  const byPungawaMap = {};
  activities.forEach((a) => {
    byTechnicianMap[a.technicianId] = (byTechnicianMap[a.technicianId] || 0) + 1;
    byPungawaMap[a.pungawaNumber] = (byPungawaMap[a.pungawaNumber] || 0) + 1;
  });
  const byTechnician = Object.keys(byTechnicianMap).sort().map((k) => ({ technicianId: k, count: byTechnicianMap[k] }));
  const byPungawa = Object.keys(byPungawaMap).sort().map((k) => ({ pungawaNumber: k, count: byPungawaMap[k] }));
  return {
    period,
    totalActivities: activities.length,
    timeSeries,
    byTechnician,
    byPungawa,
    activities,
  };
}

function generateMonthly(year, month) {
  const rng = seededRandom(monthKey(year, month) * 97 + 13);
  const days = daysInMonth(year, month);
  const total = 15 + Math.floor(rng() * 40);
  const startOffset = (year * 1000 + month * 100) % 5000;
  const activities = buildActivities(total, year, month, rng, startOffset);
  const perDay = new Array(days).fill(0);
  activities.forEach((a) => { const d = parseInt(a.aiDate.slice(8, 10), 10); perDay[d - 1] += 1; });
  const timeSeries = perDay.map((c, i) => ({ label: String(i + 1), count: c }));
  return derive(activities, { type: 'monthly', month, year }, timeSeries);
}

function generateYearly(year) {
  const monthlyCounts = [];
  for (let m = 1; m <= 12; m++) {
    const c = 8 + Math.floor(seededRandom(year * 100 + m)() * 25);
    monthlyCounts.push(c);
  }
  const startOffset = (year * 1000) % 5000;
  const activities = [];
  let idx = 0;
  for (let m = 1; m <= 12; m++) {
    const c = monthlyCounts[m - 1];
    const sub = seededRandom(year * 1000 + m);
    const subActs = buildActivities(c, year, m, sub, startOffset + idx);
    activities.push(...subActs);
    idx += c;
  }
  activities.sort((a, b) => a.aiDate.localeCompare(b.aiDate) || a.certificateNumber.localeCompare(b.certificateNumber));
  const counts = new Array(12).fill(0);
  activities.forEach((a) => { const m = parseInt(a.aiDate.slice(5, 7), 10); counts[m - 1] += 1; });
  const ts = counts.map((c, i) => ({ label: MONTHS_SHORT[i], count: c }));
  return derive(activities, { type: 'yearly', month: null, year }, ts);
}

export async function getAiReport({ type, month, year }) {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (FORCE_ERROR || (type === ERROR_FILTER.type && month === ERROR_FILTER.month && year === ERROR_FILTER.year)) {
    throw { status: 500, message: 'Failed to load the AI activity report. Please try again.' };
  }
  if (isBeforeDataStart(year)) {
    const emptySeries = type === 'monthly'
      ? Array.from({ length: daysInMonth(year, month) }, (_, i) => ({ label: String(i + 1), count: 0 }))
      : MONTHS_SHORT.map((l) => ({ label: l, count: 0 }));
    return {
      period: { type, month: type === 'monthly' ? month : null, year },
      totalActivities: 0,
      timeSeries: emptySeries,
      byTechnician: [],
      byPungawa: [],
      activities: [],
    };
  }
  if (type === 'yearly') return generateYearly(year);
  return generateMonthly(year, month);
}