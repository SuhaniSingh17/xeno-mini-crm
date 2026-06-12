/**
 * api.js — Central API client
 * All backend calls go through here.
 * Falls back to mock data if VITE_API_URL is not set (demo mode).
 */

const BASE_URL = import.meta.env.VITE_API_URL || '';
const DEMO_MODE = !BASE_URL;

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

/* ── Customers ── */
export const api = {
  customers: {
    list: (params = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/api/customers${q ? '?' + q : ''}`);
    },
    get: (id) => request(`/api/customers/${id}`),
    create: (data) => request('/api/customers', { method: 'POST', body: data }),
    bulkImport: (customers) => request('/api/customers/bulk', { method: 'POST', body: { customers } }),
  },

  orders: {
    create: (data) => request('/api/orders', { method: 'POST', body: data }),
  },

  segments: {
    list: () => request('/api/segments'),
    create: (data) => request('/api/segments', { method: 'POST', body: data }),
    preview: (id) => request(`/api/segments/${id}/preview`),
    delete: (id) => request(`/api/segments/${id}`, { method: 'DELETE' }),
  },

  campaigns: {
    list: () => request('/api/campaigns'),
    get: (id) => request(`/api/campaigns/${id}`),
    create: (data) => request('/api/campaigns', { method: 'POST', body: data }),
    send: (id) => request(`/api/campaigns/${id}/send`, { method: 'POST' }),
    delete: (id) => request(`/api/campaigns/${id}`, { method: 'DELETE'}),
  },

  analytics: {
    overview: () => request('/api/analytics/overview'),
    campaigns: () => request('/api/analytics/campaigns'),
  },
};

export { DEMO_MODE };
