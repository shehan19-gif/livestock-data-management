import { apiRequest } from './client';

/*
 * Farmer edit endpoints (API guide, section 3: Farmer Management).
 *
 * Built on the same `apiRequest` client as `farmersApi.js`, so errors arrive as
 * `Error` objects carrying the backend's `message` and a numeric `.status`
 * (400 / 401 / 403 / 404 / 500).
 *
 * GET /api/farmers/        → all farms, newest first
 * GET /api/farmers/search?query=   → partial match; 404 means no matches
 * GET /api/farmers/:id     → one farm; 404 if not found
 * PUT /api/farmers/:id     → update; send ONLY the changed fields
 */

/** GET /api/farmers/ — all farms, newest first. */
export const listFarms = () => apiRequest('/farmers/', { method: 'GET' });

/**
 * GET /api/farmers/search?query=<text> — partial, case-insensitive match on
 * farmer name, registration number, NIC, GS division and district.
 * A 404 means "no matches" and is treated as an empty result, not an error.
 */
export const searchFarms = async (query) => {
  try {
    const body = await apiRequest(
      `/farmers/search?query=${encodeURIComponent(query.trim())}`,
      { method: 'GET' }
    );
    const raw = body?.farmers ?? body?.data ?? body;
    return Array.isArray(raw) ? raw : [];
  } catch (err) {
    if (err.status === 404) return [];
    throw err;
  }
};

/** GET /api/farmers/:id — one farm. */
export const getFarm = (id) => apiRequest(`/farmers/${id}`, { method: 'GET' });

/**
 * PUT /api/farmers/:id — update. Send ONLY the changed fields.
 * `farmRegNumber`, `nicNumber`, and `technicianId` are never sent by the caller.
 */
export const updateFarm = (id, changedFields) =>
  apiRequest(`/farmers/${id}`, {
    method: 'PUT',
    body: JSON.stringify(changedFields),
  });
