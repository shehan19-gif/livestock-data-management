import { apiRequest } from './client';

export const globalSearch = (query, { signal, limit = 5 } = {}) => {
  const qs = new URLSearchParams({ q: query.trim(), limit: String(limit) });
  return apiRequest(`/search?${qs.toString()}`, { method: 'GET', signal });
};