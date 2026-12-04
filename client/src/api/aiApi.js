import { apiRequest } from './client';

/**
 * AI (artificial insemination) endpoints — API guide section 5
 * "AI, Pregnancy Test and Birth" (`/api/ai`, all routes Technician only),
 * plus the animal lookup from section 4 (GET /api/animals/search).
 *
 * Section 5 is a DRAFT in the guide: routes, methods, URL params and the
 * Technician-only access are final, but NO request bodies or response shapes
 * are documented yet ("aiController.js not yet received"). Every backend field
 * name this file writes is therefore an assumption and lives in the constant
 * block directly below — nothing outside this file knows a backend field name.
 *
 * Errors arrive from `apiRequest` as `Error` objects with the backend's
 * `message` and a numeric `.status`; they are passed through unchanged so the
 * page can show the server message verbatim (a 400 caused by a wrong field
 * name is then visible immediately).
 */

// CONFIRMED by the backend developer's database record.
export const AI_REQUEST_FIELDS = {
  animalId: 'animalId',                    // animal _id
  farmerId: 'farmerId',                    // farmer _id
  aiDate: 'aiDate',                        // 'YYYY-MM-DD'
  certificateNumber: 'aiCertificateNumber',
  pungawaNumber: 'numberPungawa',
};

// ── AI records (/api/ai, Technician only) ──

// POST /api/ai/create — record one AI event.
export const createAiRecord = (payload) =>
  apiRequest('/ai/create', { method: 'POST', body: JSON.stringify(payload) });

// GET /api/ai/ — all AI records.
export const listAiRecords = () => apiRequest('/ai/', { method: 'GET' });

// GET /api/ai/:id — one AI record.
export const getAiRecord = (id) =>
  apiRequest(`/ai/${encodeURIComponent(id)}`, { method: 'GET' });

// GET /api/ai/animal/:animalId — AI records for one animal.
export const listAiForAnimal = (animalId) =>
  apiRequest(`/ai/animal/${encodeURIComponent(animalId)}`, { method: 'GET' });

// PUT /api/ai/:id — update one AI record.
export const updateAiRecord = (id, body) =>
  apiRequest(`/ai/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(body) });

// DELETE /api/ai/:id — delete one AI record.
export const deleteAiRecord = (id) =>
  apiRequest(`/ai/${encodeURIComponent(id)}`, { method: 'DELETE' });

// ── Animal lookup (confirmed API, guide section 4) ──

/**
 * GET /api/animals/search?query=<earMark> (Technician only).
 *
 * The backend match is partial on earMark OR name, so the result is narrowed
 * to animals whose `earMark` equals the typed value exactly (trimmed,
 * case-insensitive). Ear marks are unique per farmer only, so more than one
 * exact match is possible and is returned as-is for the page to choose from.
 *
 * 404 means "no results" and resolves to `[]`, never an error. Any other
 * failure propagates unchanged (`.status` / `.message`).
 */
export const searchAnimalsByEarMark = async (earMark) => {
  const wanted = String(earMark ?? '').trim();
  if (!wanted) return [];

  let body;
  try {
    body = await apiRequest(`/animals/search?query=${encodeURIComponent(wanted)}`, {
      method: 'GET',
    });
  } catch (err) {
    if (err.status === 404) return [];
    throw err;
  }

  const raw = body?.animals ?? body?.data ?? body;
  const list = Array.isArray(raw) ? raw : [];
  const target = wanted.toLowerCase();
  return list.filter(
    (animal) => String(animal?.earMark ?? '').trim().toLowerCase() === target
  );
};

/**
 * Pure builder: AI form state + resolved animal → POST /api/ai/create body,
 * keyed by AI_REQUEST_FIELDS.
 *
 *  * Text fields are trimmed.
 *  * animalId = animal._id; farmerId = animal.farmerId._id (populated object)
 *    or animal.farmerId when the backend returns a bare id.
 *  * aiDate is the date field's plain 'YYYY-MM-DD' string — no Date object,
 *    no time, no timezone conversion.
 *  * The body has exactly the five AI_REQUEST_FIELDS keys.
 *  * Never includes technicianId (set by the server, as in the saved record)
 *    or officerName.
 */
export function buildAiPayload(form, animal) {
  const farmer = animal?.farmerId;
  const farmerObjectId = farmer && typeof farmer === 'object' ? farmer._id : farmer;

  // pastBirth* are NOT sent: not in the backend's AI record (probably belongs to the birth record). Confirm with backend.
  return {
    [AI_REQUEST_FIELDS.animalId]: String(animal?._id ?? '').trim(),
    [AI_REQUEST_FIELDS.farmerId]: String(farmerObjectId ?? '').trim(),
    [AI_REQUEST_FIELDS.aiDate]: String(form.aiDate ?? '').trim(),
    [AI_REQUEST_FIELDS.certificateNumber]: String(form.certificateNumber ?? '').trim(),
    [AI_REQUEST_FIELDS.pungawaNumber]: String(form.pungawaNumber ?? '').trim(),
  };
}
