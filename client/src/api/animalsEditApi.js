import { apiRequest } from './client';

/*
 * Animal edit endpoints (API guide, section 4: Animal Management, Technician
 * only — an Admin gets 403).
 *
 * Built on the same `apiRequest` client as `animalsApi.js`, so errors arrive as
 * `Error` objects carrying the backend's `message` and a numeric `.status`
 * (400 / 401 / 403 / 404 / 500).
 *
 * GET /api/animals/                  → all animals, newest first
 * GET /api/animals/search?query=     → partial match on ear mark or name
 * GET /api/animals/farmer/:farmerId  → the animals of one farm
 * GET /api/animals/:id               → one animal; 404 if not found
 * PUT /api/animals/:id               → update; send ONLY the changed fields
 */

/** GET /api/animals/ — all animals, newest first. */
export const listAnimals = () => apiRequest('/animals/', { method: 'GET' });

/**
 * GET /api/animals/search?query=&category=&breed=&farmerId= (all optional).
 * A 404 means "no matches" and is treated as an empty result, not an error.
 */
export const searchAnimals = async (params = {}) => {
  const qs = new URLSearchParams();
  if (params.query) qs.set('query', params.query);
  if (params.category) qs.set('category', params.category);
  if (params.breed) qs.set('breed', params.breed);
  if (params.farmerId) qs.set('farmerId', params.farmerId);

  try {
    const body = await apiRequest(`/animals/search?${qs.toString()}`, {
      method: 'GET',
    });
    const raw = body?.animals ?? body?.data ?? body;
    return Array.isArray(raw) ? raw : [];
  } catch (err) {
    if (err.status === 404) return [];
    throw err;
  }
};

/** GET /api/animals/farmer/:farmerId — the animals of one farm ([] if none). */
export const listAnimalsByFarm = async (farmerId) => {
  try {
    const body = await apiRequest(`/animals/farmer/${farmerId}`, {
      method: 'GET',
    });
    const raw = body?.animals ?? body?.data ?? body;
    return Array.isArray(raw) ? raw : [];
  } catch (err) {
    if (err.status === 404) return [];
    throw err;
  }
};

/** GET /api/animals/:id — one animal. */
export const getAnimal = (id) => apiRequest(`/animals/${id}`, { method: 'GET' });

/**
 * PUT /api/animals/:id — update. Send ONLY the changed fields.
 * `earMark`, `farmerId`, and `technicianId` are never sent by the caller.
 */
export const updateAnimal = (id, changedFields) =>
  apiRequest(`/animals/${id}`, {
    method: 'PUT',
    body: JSON.stringify(changedFields),
  });
