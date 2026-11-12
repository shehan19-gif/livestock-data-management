// TODO: replace with real API call to /api/reports/farmers/monthly and /yearly,
// mapping the response into this normalized shape.

import { DEFAULT_DISTRICT } from '../config/office.js';

// Badulla-area veterinary divisions (placeholders for testing only).
// TODO: replace with real veterinary division data from the backend.
const VET_DIVISIONS = ['Haliela', 'Passara', 'Lunugala', 'Badulla', 'Bandarawela', 'Welimada'];
const FORCE_ERROR = false;
const ERROR_FILTER = { type: 'monthly', month: 7, year: 2026 };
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
function pickVetDivision(rng) { return VET_DIVISIONS[Math.floor(rng() * VET_DIVISIONS.length)]; }
function generateMonthly(year, month) {
  const rng = seededRandom(monthKey(year, month) * 97 + 13);
  const days = daysInMonth(year, month);
  const total = 15 + Math.floor(rng() * 40);
  const perDay = new Array(days).fill(0);
  for (let i = 0; i < total; i++) { const d = Math.floor(rng() * days); perDay[d] += 1; }
  const timeSeries = perDay.map((c, i) => ({ label: String(i + 1), count: c }));
  const startOffset = (year * 1000 + month * 100) % 5000;
  const farms = [];
  for (let i = 0; i < total; i++) {
    const day = 1 + Math.floor(rng() * days);
    const vetDivision = pickVetDivision(rng);
    const hh = String(Math.floor(rng() * 24)).padStart(2, '0');
    const mm = String(Math.floor(rng() * 60)).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const mmStr = String(month).padStart(2, '0');
    farms.push({ registrationNumber: 'P-' + String(startOffset + i + 1).padStart(4, '0'), farmerName: 'Farmer ' + (startOffset + i + 1), nic: (1980 + (i % 25)) + String(100000000 + (i * 37) % 900000000).slice(0, 9), district: DEFAULT_DISTRICT, veterinaryDivision: vetDivision, registeredAt: year + '-' + mmStr + '-' + dd + 'T' + hh + ':' + mm + ':00Z' });
  }
  farms.sort((a, b) => new Date(a.registeredAt) - new Date(b.registeredAt));
  return { period: { type: 'monthly', month, year }, totalFarms: total, timeSeries, farms };
}
function generateYearly(year) {
  const rng = seededRandom(year * 997 + 7);
  const monthlyCounts = [];
  let total = 0;
  for (let m = 1; m <= 12; m++) { const c = 8 + Math.floor(seededRandom(year * 100 + m)() * 35); monthlyCounts.push(c); total += c; }
  const timeSeries = monthlyCounts.map((c, i) => ({ label: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][i], count: c }));
  const startOffset = (year * 1000) % 5000;
  const farms = [];
  let idx = 0;
  for (let m = 1; m <= 12; m++) {
    const c = monthlyCounts[m - 1];
    for (let j = 0; j < c; j++) {
      const vetDivision = pickVetDivision(rng);
      const day = 1 + Math.floor(rng() * daysInMonth(year, m));
      const hh = String(Math.floor(rng() * 24)).padStart(2, '0');
      const mm = String(Math.floor(rng() * 60)).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      const mmStr = String(m).padStart(2, '0');
      farms.push({ registrationNumber: 'P-' + String(startOffset + idx + 1).padStart(4, '0'), farmerName: 'Farmer ' + (startOffset + idx + 1), nic: (1980 + (idx % 25)) + String(100000000 + (idx * 37) % 900000000).slice(0, 9), district: DEFAULT_DISTRICT, veterinaryDivision: vetDivision, registeredAt: year + '-' + mmStr + '-' + dd + 'T' + hh + ':' + mm + ':00Z' });
      idx += 1;
    }
  }
  farms.sort((a, b) => new Date(a.registeredAt) - new Date(b.registeredAt));
  return { period: { type: 'yearly', month: null, year }, totalFarms: total, timeSeries, farms };
}
export async function getFarmReport({ type, month, year }) {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (FORCE_ERROR) { throw { status: 500, message: 'Failed to load the farm report.' }; }
  if (isBeforeDataStart(year)) {
    const emptySeries = type === 'monthly'
      ? Array.from({ length: daysInMonth(year, month) }, (_, i) => ({ label: String(i + 1), count: 0 }))
      : ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((l) => ({ label: l, count: 0 }));
    return { period: { type, month: type === 'monthly' ? month : null, year }, totalFarms: 0, timeSeries: emptySeries, farms: [] };
  }
  if (type === 'yearly') return generateYearly(year);
  return generateMonthly(year, month);
}