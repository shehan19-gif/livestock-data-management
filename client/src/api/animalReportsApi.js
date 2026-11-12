// TODO: replace with real API call to the animal report endpoints (monthly and
// yearly), mapping the response into this normalized shape.
import { CATEGORY_ORDER, BREED_ORDER } from '../utils/animalLabels.js';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Flip to true (or select the ERROR_FILTER combination below) to exercise the
// error state. Uses a different combination than the farm report.
const FORCE_ERROR = false;
const ERROR_FILTER = { type: 'monthly', month: 8, year: 2026 };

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

function buildAnimals(total, year, monthOrNull, rng, startOffset) {
  const animals = [];
  const month = monthOrNull;
  for (let i = 0; i < total; i++) {
    let m, day;
    if (month) {
      m = month;
      day = 1 + Math.floor(rng() * daysInMonth(year, m));
    } else {
      m = 1 + Math.floor(rng() * 12);
      day = 1 + Math.floor(rng() * daysInMonth(year, m));
    }
    const category = pick(CATEGORY_ORDER, rng);
    const gender = category === 'male' ? 'male' : 'female';
    const breed = pick(BREED_ORDER, rng);
    const district = 'Badulla';
    const hh = pad2(Math.floor(rng() * 24));
    const mm = pad2(Math.floor(rng() * 60));
    const dd = pad2(day);
    const mmStr = pad2(m);
    const registeredAt = `${year}-${mmStr}-${dd}T${hh}:${mm}:00Z`;
    const farmIndex = (i * 7 + 3) % 15 + 1;
    const farmRegNumber = 'P-' + String(farmIndex).padStart(4, '0');
    const farmerName = 'Farmer ' + farmIndex;
    const birthYear = year - (1 + Math.floor(rng() * 4));
    const birthMonth = 1 + Math.floor(rng() * 12);
    const birthDay = 1 + Math.floor(rng() * daysInMonth(birthYear, birthMonth));
    const birthDate = `${birthYear}-${pad2(birthMonth)}-${pad2(birthDay)}`;
    animals.push({
      earMark: 'EM-' + String(startOffset + i + 1).padStart(4, '0'),
      farmRegNumber,
      farmerName,
      district,
      category,
      gender,
      breed,
      birthDate,
      registeredAt,
    });
  }
  animals.sort((a, b) => new Date(a.registeredAt) - new Date(b.registeredAt));
  return animals;
}
function derive(animals, period, timeSeries) {
  const byCategory = CATEGORY_ORDER.map((cat) => ({
    category: cat,
    count: animals.filter((a) => a.category === cat).length,
  }));
  const byBreed = BREED_ORDER.map((b) => ({
    breed: b,
    count: animals.filter((a) => a.breed === b).length,
  }));
  const byGender = [
    { gender: 'female', count: animals.filter((a) => a.gender === 'female').length },
    { gender: 'male', count: animals.filter((a) => a.gender === 'male').length },
  ];
  return {
    period,
    totalAnimals: animals.length,
    timeSeries,
    byCategory,
    byBreed,
    byGender,
    animals,
  };
}

function generateMonthly(year, month) {
  const rng = seededRandom(monthKey(year, month) * 97 + 13);
  const days = daysInMonth(year, month);
  const total = 20 + Math.floor(rng() * 60);
  const startOffset = (year * 1000 + month * 100) % 5000;
  const animals = buildAnimals(total, year, month, rng, startOffset);
  const perDay = new Array(days).fill(0);
  animals.forEach((a) => { const d = new Date(a.registeredAt).getUTCDate(); perDay[d - 1] += 1; });
  const timeSeries = perDay.map((c, i) => ({ label: String(i + 1), count: c }));
  return derive(animals, { type: 'monthly', month, year }, timeSeries);
}

function generateYearly(year) {
  const rng = seededRandom(year * 997 + 7);
  const monthlyCounts = [];
  for (let m = 1; m <= 12; m++) {
    const c = 10 + Math.floor(seededRandom(year * 100 + m)() * 30);
    monthlyCounts.push(c);
  }
  const timeSeries = monthlyCounts.map((c, i) => ({ label: MONTHS_SHORT[i], count: c }));
  const startOffset = (year * 1000) % 5000;
  const controlled = [];
  let idx = 0;
  for (let m = 1; m <= 12; m++) {
    const c = monthlyCounts[m - 1];
    for (let j = 0; j < c; j++) {
      const day = 1 + Math.floor(rng() * daysInMonth(year, m));
      const category = pick(CATEGORY_ORDER, rng);
      const gender = category === 'male' ? 'male' : 'female';
      const breed = pick(BREED_ORDER, rng);
      const district = 'Badulla';
      const hh = pad2(Math.floor(rng() * 24));
      const mm = pad2(Math.floor(rng() * 60));
      const dd = pad2(day);
      const mmStr = pad2(m);
      const registeredAt = `${year}-${mmStr}-${dd}T${hh}:${mm}:00Z`;
      const farmIndex = (idx * 7 + 3) % 15 + 1;
      const birthYear = year - (1 + Math.floor(rng() * 4));
      const birthMonth = 1 + Math.floor(rng() * 12);
      const birthDay = 1 + Math.floor(rng() * daysInMonth(birthYear, birthMonth));
      const birthDate = `${birthYear}-${pad2(birthMonth)}-${pad2(birthDay)}`;
      controlled.push({
        earMark: 'EM-' + String(startOffset + idx + 1).padStart(4, '0'),
        farmRegNumber: 'P-' + String(farmIndex).padStart(4, '0'),
        farmerName: 'Farmer ' + farmIndex,
        district,
        category,
        gender,
        breed,
        birthDate,
        registeredAt,
      });
      idx += 1;
    }
  }
  controlled.sort((a, b) => new Date(a.registeredAt) - new Date(b.registeredAt));
  return derive(controlled, { type: 'yearly', month: null, year }, timeSeries);
}

export async function getAnimalReport({ type, month, year }) {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (FORCE_ERROR || (type === ERROR_FILTER.type && month === ERROR_FILTER.month && year === ERROR_FILTER.year)) {
    throw { status: 500, message: 'Failed to load the animal report. Please try again.' };
  }
  if (isBeforeDataStart(year)) {
    const emptySeries = type === 'monthly'
      ? Array.from({ length: daysInMonth(year, month) }, (_, i) => ({ label: String(i + 1), count: 0 }))
      : MONTHS_SHORT.map((l) => ({ label: l, count: 0 }));
    return {
      period: { type, month: type === 'monthly' ? month : null, year },
      totalAnimals: 0,
      timeSeries: emptySeries,
      byCategory: CATEGORY_ORDER.map((c) => ({ category: c, count: 0 })),
      byBreed: BREED_ORDER.map((b) => ({ breed: b, count: 0 })),
      byGender: [{ gender: 'female', count: 0 }, { gender: 'male', count: 0 }],
      animals: [],
    };
  }
  if (type === 'yearly') return generateYearly(year);
  return generateMonthly(year, month);
}

