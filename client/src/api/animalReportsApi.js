// Animal Registration report.
// Uses GET /api/reports/animals?period=monthly&month=M&year=Y | ?period=yearly&year=Y
// per Reports_API_Documentation.pdf (Reports API v1). Admin, Technician.
// The optional category / breed filters are not sent.
// Envelope: { reportTitle, period, periodType, totalRecords, generatedAt, columns[], data[] };
// data[] already holds only the requested period.
import { reportRequest } from './reportClient';
import { CATEGORY_ORDER, BREED_ORDER } from '../utils/animalLabels.js';
import { DEFAULT_DISTRICT } from '../config/office.js';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_BY_NAME = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const COLOMBO_OFFSET_MS = (5 * 60 + 30) * 60 * 1000; // UTC+05:30

function daysInMonth(year, month) { return new Date(Date.UTC(year, month, 0)).getUTCDate(); }
function pad2(n) { return String(n).padStart(2, '0'); }
function monthFromName(name) { return MONTH_BY_NAME[String(name).slice(0, 3).toLowerCase()] || null; }

// Trailing time after a date: '' → {}; ', 08:30' / ' 08:30:15' / ' 8:30 PM' → { hh, mm }; else null.
function parseTime(rest) {
  const s = rest.trim().replace(/^,\s*/, '').replace(/^at\s+/i, '');
  if (!s) return {};
  const t = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*([ap])\.?m\.?)?$/i);
  if (!t) return null;
  let hh = Number(t[1]);
  const mm = Number(t[2]);
  if (t[3]) {
    if (hh < 1 || hh > 12) return null;
    hh = (hh % 12) + (t[3].toLowerCase() === 'p' ? 12 : 0);
  }
  return { hh, mm };
}

// ASSUMED — date format not documented. The API returns formatted Asia/Colombo
// date strings. Accepts ISO (with Z/offset → converted to Colombo time), numeric
// DD/MM/YYYY (MM/DD/YYYY when the 2nd number > 12; for a monthly request a
// day/month swap is used when only the swapped reading gives the requested
// month), and textual months ("7 Dec 2026", "Dec 7, 2026"), each with an
// optional time. Returns { year, month, day[, hh, mm] } or null; a date outside
// the requested year is null (not placeable).
function parseReportDate(value, period) {
  if (value === undefined || value === null) return null;
  const s = String(value).trim();
  if (!s || s === '-' || /^not recorded$/i.test(s)) return null;

  let p = null;
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/i);
  if (m) {
    if (m[6]) {
      const t = Date.parse(s);
      if (Number.isNaN(t)) return null;
      const d = new Date(t + COLOMBO_OFFSET_MS);
      p = { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hh: d.getUTCHours(), mm: d.getUTCMinutes() };
    } else {
      p = { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
      if (m[4] !== undefined) { p.hh = Number(m[4]); p.mm = Number(m[5]); }
    }
  } else if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(.*)$/))) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    let day = b > 12 ? b : a;
    let month = b > 12 ? a : b;
    if (period && period.type === 'monthly' && month !== period.month && day === period.month) {
      [day, month] = [month, day];
    }
    const time = parseTime(m[4]);
    if (!time) return null;
    p = { year: Number(m[3]), month, day, ...time };
  } else if ((m = s.match(/^(\d{1,2})\s+([A-Za-z]+)\.?,?\s+(\d{4})(.*)$/))) {
    const month = monthFromName(m[2]);
    const time = parseTime(m[4]);
    if (!month || !time) return null;
    p = { year: Number(m[3]), month, day: Number(m[1]), ...time };
  } else if ((m = s.match(/^([A-Za-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})(.*)$/))) {
    const month = monthFromName(m[1]);
    const time = parseTime(m[4]);
    if (!month || !time) return null;
    p = { year: Number(m[3]), month, day: Number(m[2]), ...time };
  }

  if (!p) return null;
  if (p.month < 1 || p.month > 12 || p.day < 1 || p.day > daysInMonth(p.year, p.month)) return null;
  if (p.hh !== undefined && (p.hh > 23 || p.mm > 59)) return null;
  if (period && p.year !== period.year) return null;
  return p;
}

// Parsed date → ISO in Colombo time (noon when the value had no time).
function toIso(p) {
  const time = p.hh !== undefined ? `${pad2(p.hh)}:${pad2(p.mm)}` : '12:00';
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}T${time}:00+05:30`;
}

function bucketIndex(p, type, month) {
  if (!p) return -1;
  if (type === 'monthly') return p.month === month ? p.day - 1 : -1;
  return p.month - 1;
}

function emptySeries(type, month, year) {
  return type === 'monthly'
    ? Array.from({ length: daysInMonth(year, month) }, (_, i) => ({ label: String(i + 1), count: 0 }))
    : MONTHS_SHORT.map((label) => ({ label, count: 0 }));
}


// Parsed date → plain YYYY-MM-DD.
function toPlain(p) { return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`; }

// Oldest first; rows without a date go last.
function byIsoDate(x, y) { return (!x) - (!y) || (x < y ? -1 : x > y ? 1 : 0); }

// API category → report key used by animalLabels.js (case-insensitive). Values
// not listed (e.g. "FullAmount") stay raw on the row and are not counted in byCategory.
const CATEGORY_FROM_API = {
  milking: 'milking',
  heifer: 'heifers',
  heifers: 'heifers',
  cub: 'femaleCalf',
  cubs: 'femaleCalf',
  calf: 'femaleCalf',
  bull: 'male',
  bulls: 'male',
  male: 'male',
};

function mapCategory(value) {
  const raw = value == null ? '' : String(value);
  return CATEGORY_FROM_API[raw.trim().toLowerCase()] || raw;
}

// Local → local; Hybrid → its breedDetail (european / indian). Anything else stays raw.
function mapBreed(breed, breedDetail) {
  const b = breed == null ? '' : String(breed).trim().toLowerCase();
  if (b === 'local') return 'local';
  if (b === 'hybrid') {
    const detail = breedDetail == null ? '' : String(breedDetail).trim().toLowerCase();
    if (detail === 'european' || detail === 'indian') return detail;
  }
  return breed == null ? '' : String(breed);
}

function mapGender(value) {
  const g = value == null ? '' : String(value).trim().toLowerCase();
  return g === 'male' || g === 'female' ? g : (value == null ? '' : String(value));
}

export async function getAnimalReport({ type, month, year }) {
  const y = Number(year);
  const m = type === 'monthly' ? Number(month) : null;
  const query = type === 'monthly' ? { period: 'monthly', month: m, year: y } : { period: 'yearly', year: y };
  const url = `/reports/animals?${new URLSearchParams(query)}`;

  const body = await reportRequest(url);
  if (!Array.isArray(body?.data)) throw new Error('Unexpected report response.');
  const list = body.data;

  const period = { type, month: m, year: y };
  const parsed = list.map((r) => parseReportDate(r?.registeredDate, period));
  const timeSeries = emptySeries(type, m, y);
  let unplaced = 0;
  parsed.forEach((p) => {
    const idx = bucketIndex(p, type, m);
    if (idx < 0 || !timeSeries[idx]) unplaced += 1;
    else timeSeries[idx].count += 1;
  });
  console.log('[report-api-debug]', 'animals', { url, totalRecords: body.totalRecords, rows: list.length, columns: body.columns, sampleRawDates: list.slice(0, 3).map((r) => r.registeredDate ?? r.aiDate), parsedSample: parsed.slice(0, 3), unplaced });

  const animals = list.map((r, i) => {
    const birth = parseReportDate(r.birthdate);
    return {
      earMark: r.earMark ?? '',
      farmRegNumber: r.farmRegNumber ?? '',
      farmerName: r.farmerName ?? '',
      district: r.district || DEFAULT_DISTRICT,
      category: mapCategory(r.category),
      gender: mapGender(r.gender),
      breed: mapBreed(r.breed, r.breedDetail),
      birthDate: birth ? toPlain(birth) : '',
      registeredAt: parsed[i] ? toIso(parsed[i]) : '',
    };
  });
  animals.sort((a, b) => byIsoDate(a.registeredAt, b.registeredAt));

  return {
    period,
    totalAnimals: animals.length,
    timeSeries,
    byCategory: CATEGORY_ORDER.map((category) => ({ category, count: animals.filter((a) => a.category === category).length })),
    byBreed: BREED_ORDER.map((breed) => ({ breed, count: animals.filter((a) => a.breed === breed).length })),
    byGender: [
      { gender: 'female', count: animals.filter((a) => a.gender === 'female').length },
      { gender: 'male', count: animals.filter((a) => a.gender === 'male').length },
    ],
    animals,
  };
}
