import { apiRequest } from './client';

/**
 * Animal management endpoints (API guide, section 4: Animal Management,
 * route POST `/api/animals/create`, Technician only), plus the farm lookup
 * (GET /api/farmers/search, section 3).
 *
 * Built on the same `apiRequest` client as `usersApi.js` and `farmersApi.js`,
 * so errors arrive as `Error` objects carrying the backend's `message` and a
 * numeric `.status` (400 / 401 / 403 / 404 / 409 / 500) — the animal
 * registration page keys its error handling off that, mirroring the Farm
 * Registration form.
 *
 * The backend expects capitalised first letters in the request body
 * (gender "Male"/"Female", category "Milking"/"Heifers"/...,
 * breed "Hybrid"/"Local"). The form's internal option values and on-screen
 * labels stay exactly as they are; only the values written into the request
 * body change, and only in the `ANIMAL_CONSTANTS` block below — one line per
 * value, so a changed value is a one-line fix.
 *   GENDER_VALUES: Male / Female
 *   CATEGORY_VALUES: Milking / Heifers / Calf / Male  (form's femaleCalf → Calf)
 *   BIRTH_DATE_FORMAT: YYYY-MM-DD
 *
 * The female calf API value ("Calf") is provisional: the backend developer's
 * message was cut off. It must be confirmed by the real API test in Section 3
 * of the task prompt before this task is finished.
 */

/**
 * API-facing values for the animal registration request body. The gender and
 * category values are confirmed by the backend developer (capitalised first
 * letter); the female calf value ("Calf") is provisional pending the Section 3
 * test. breed/breedDetail pass through unchanged ("Hybrid"/"Local",
 * "European"/"Indian").
 */
export const ANIMAL_CONSTANTS = {
  // The backend expects capitalised first letters. These are the values
  // written into the request body, keyed by the form's internal option value.
  // The form's internal option values and on-screen labels stay unchanged —
  // only this block (plus buildAnimalPayload) maps them to API values.
  GENDER_TO_API: { male: 'Male', female: 'Female' },
  CATEGORY_TO_API: {
    milking: 'Milking',
    heifers: 'Heifers',
    femaleCalf: 'Calf', // provisional — backend message was cut off; confirm via Section 3 test
    male: 'Male',
  },
  BIRTH_DATE_FORMAT: 'YYYY-MM-DD',
};

// POST /api/animals/create — register one animal against a farm (Technician only).
export const createAnimal = (payload) =>
  apiRequest('/animals/create', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

/**
 * GET /api/farmers/search?query=<regNumber> — partial, case-insensitive match
 * on farmer name, registration number, NIC, GS division and district.
 *
 * Returns the array of matching farms (never throws on 404 — a 404 simply
 * means no matches and is treated as "not found", not an error). Any other
 * failure propagates as an `Error` with `.status` and `.message`.
 */
export const findFarmByRegNumber = async (regNumber) => {
  try {
    const body = await apiRequest(
      `/farmers/search?query=${encodeURIComponent(regNumber.trim())}`,
      { method: 'GET' }
    );
    const raw = body?.farmers ?? body?.data ?? body;
    return Array.isArray(raw) ? raw : [];
  } catch (err) {
    if (err.status === 404) return [];
    throw err;
  }
};

/**
 * Build the POST /api/animals/create request body from the animal form state
 * and the resolved farm's `_id` (passed in as `farmerId`). Pure — no side
 * effects, so it can be tested on its own.
 *
 * Rules:
 *  * Text fields are trimmed.
 *  * `name` is included only when not blank (never invent a name, never copy
 *    the ear mark into it).
 *  * `breed` is `form.breed` (`Hybrid` | `Local`).
 *  * `breedDetail` is present only when breed is `Hybrid` — Local sends no
 *    `breedDetail` key (sending it is a 400 error).
 *  * Gender/category/breed/breedDetail values come from `ANIMAL_CONSTANTS`
 *    above, so the capitalised values the backend expects are written into
 *    the request body while the form's internal values/labels stay unchanged.
 *  * Never includes `technicianId`, `officerNumber`, or `farmRegNumber`.
 */
export function buildAnimalPayload(form, farmerId) {
  const gender = ANIMAL_CONSTANTS.GENDER_TO_API[form.gender];
  const category = ANIMAL_CONSTANTS.CATEGORY_TO_API[form.category];

  const payload = {
    farmerId: String(farmerId).trim(),
    earMark: String(form.earMark).trim(),
    birthDate: form.birthDate,
    gender,
    category,
    breed: form.breed,
  };

  if (form.breed === 'Hybrid') {
    payload.breedDetail = form.breedDetail;
  }

  if (form.name && String(form.name).trim()) {
    payload.name = String(form.name).trim();
  }

  return payload;
}