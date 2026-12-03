/**
 * Unified API client for Enterprise AI Operations Hub.
 * Calls the FastAPI gateway via /api proxy (or VITE_API_BASE_URL).
 */
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

async function requestJson(path, options = {}) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const res = await fetch(`${API_BASE}${cleanPath}`, options);

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const detail = data?.detail || `HTTP ${res.status} ${res.statusText}`;
    throw new Error(detail);
  }
  return data;
}

export const platformApi = {
  health: () => requestJson('/platform/health'),
  overview: () => requestJson('/platform/overview'),
  audit: (agent = 'all', limit = 100) =>
    requestJson(`/platform/audit?agent=${encodeURIComponent(agent)}&limit=${limit}`),
};

export const expenseApi = {
  health: () => requestJson('/expense/health'),
  parseReceipt: (formData) =>
    requestJson('/expense/parse-receipt', {
      method: 'POST',
      body: formData,
    }),
  bulkParseReceipts: (formData) =>
    requestJson('/expense/receipts/bulk', {
      method: 'POST',
      body: formData,
    }),
  getDashboard: () => requestJson('/expense/analytics/dashboard'),
  getReceipts: (limit = 100, status = '') => {
    const qs = new URLSearchParams({ limit: String(limit) });
    if (status) qs.set('status', status);
    return requestJson(`/expense/receipts?${qs.toString()}`);
  },
  getReceipt: (receiptId) => requestJson(`/expense/receipts/${encodeURIComponent(receiptId)}`),
  getEmployeeReceipts: (employeeId, limit = 50) =>
    requestJson(`/expense/receipts/employee/${encodeURIComponent(employeeId)}?limit=${limit}`),
  reviewReceipt: (receiptId, payload) =>
    requestJson(`/expense/receipts/${encodeURIComponent(receiptId)}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getPolicies: () => requestJson('/expense/policies'),
  getAudit: (limit = 100) => requestJson(`/expense/audit?limit=${limit}`),
};

export const itApi = {
  health: () => requestJson('/it/health'),
  chat: (payload) =>
    requestJson('/it/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getKnowledgeBase: (search = '', category = '') => {
    const qs = new URLSearchParams();
    if (search) qs.set('search', search);
    if (category) qs.set('category', category);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson(`/it/knowledge-base${suffix}`);
  },
  getKBEntry: (id) => requestJson(`/it/knowledge-base/${encodeURIComponent(id)}`),
  getRequests: () => requestJson('/it/requests'),
  getTickets: () => requestJson('/it/tickets'),
  getTicket: (id) => requestJson(`/it/tickets/${encodeURIComponent(id)}`),
  updateTicket: (id, payload) =>
    requestJson(`/it/tickets/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getAudit: (limit = 100) => requestJson(`/it/audit?limit=${limit}`),
};
