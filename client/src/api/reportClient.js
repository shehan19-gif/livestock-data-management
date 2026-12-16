// Client for GET /api/reports/... — those responses are a plain report envelope
// (reportTitle, period, totalRecords, columns, data) with no `success` flag, so the
// shared apiRequest (which requires body.success) cannot be used for them.
const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export async function reportRequest(path) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'GET',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  });

  let body;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  // Failure: non-2xx, no JSON body, or the backend explicitly says success:false.
  if (!res.ok || body === null || body.success === false) {
    const error = new Error(body?.message || `Request failed (${res.status})`);
    error.status = res.status;
    throw error;
  }

  return body;
}

export default reportRequest;
