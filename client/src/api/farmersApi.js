import { apiRequest } from './client';

/**
 * Farmer management endpoints (API guide, section 3: Farmer Management,
 * route POST `/api/farmers/create`).
 *
 * Built on the same `apiRequest` client as `usersApi.js`, so errors arrive as
 * `Error` objects carrying the backend's `message` and a numeric `.status`
 * (400 / 401 / 403 / 404 / 409 / 500) — the farm registration page keys its
 * error handling off that.
 *
 * The request body shape is fixed by the backend developer (see
 * context/login/farm_Reg_API.md section 1): `farmRegNumber`, `farmerName`,
 * `nicNumber`, `address`, `telephoneNumber`, `district`,
 * `divisionalSecretariat`, `veterinaryDivision`, `gsDivision` and a sparse
 * `animals.cows` / `animals.buffalos` matrix. `technicianId` is never sent —
 * the server sets it from the logged-in user.
 */

// POST /api/farmers/create — register a new farm with its cattle/buffalo counts.
export const createFarmer = (payload) =>
  apiRequest('/farmers/create', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

/**
 * Normalise a Sri Lankan phone number before it is sent to the API:
 * strip spaces, convert a leading +94 to 0
 * (e.g. "+9477 123 4567" → "0771234567").
 * The API requires exactly 10 digits — the caller must reject anything else
 * before submitting (see the phone rule in FarmRegistrationPage.validate).
 */
export function normalizePhone(value) {
  const digits = String(value ?? '').replace(/\s+/g, '');
  return digits.startsWith('+94') ? '0' + digits.slice(3) : digits;
}

/**
 * Build the POST /api/farmers/create request body from the farm registration
 * form state and the animal counts. Pure — no side effects, so it can be
 * tested on its own (see context/login/farm_Reg_API.md section 8 check 1).
 *
 * Rules (final, from the backend developer):
 *  * Text fields are trimmed; a trailing NIC letter (v/x) is sent uppercase.
 *  * Phone is sent normalised (see normalizePhone above).
 *  * `animals.cows` and `animals.buffalos` sit side by side — a species is
 *    included only when it has at least one filled cell.
 *  * Send only cells the user filled in (a typed 0 is sent as 0), omit empty
 *    cells, omit a category with no filled cell. Counts are numbers, never
 *    strings. The form's `femaleCalves` category is sent as `calf`.
 */
export function buildFarmPayload(form, counts) {
  const telephoneNumber = normalizePhone(form.contactNumber);

  const animals = {};
  for (const species of ['cows', 'buffalos']) {
    const matrix = buildCountsMatrix(counts[species]);
    if (Object.keys(matrix).length > 0) {
      animals[species] = matrix;
    }
  }

  return {
    farmRegNumber: String(form.farmRegNumber).trim(),
    farmerName: String(form.farmerName).trim(),
    nicNumber: String(form.nic).trim().replace(/[vx]$/i, (m) => m.toUpperCase()),
    address: String(form.farmAddress).trim(),
    telephoneNumber,
    district: form.district,
    divisionalSecretariat: String(form.dsDivision).trim(),
    veterinaryDivision: String(form.veterinaryDivision).trim(),
    gsDivision: String(form.gnDivision).trim(),
    animals,
  };
}

function buildCountsMatrix(speciesCounts) {
  const matrix = {};
  for (const category of Object.keys(speciesCounts)) {
    // The form shows "Female calves (under 1 year)"; the API calls it `calf`.
    const apiCategory = category === 'femaleCalves' ? 'calf' : category;
    const breeds = {};
    for (const breed of ['european', 'indian', 'local']) {
      const raw = speciesCounts[category][breed];
      if (raw === '' || raw === undefined || raw === null) continue;
      breeds[breed] = Number(raw);
    }
    if (Object.keys(breeds).length > 0) {
      matrix[apiCategory] = breeds;
    }
  }
  return matrix;
}