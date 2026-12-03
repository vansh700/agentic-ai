/**
 * API service — all calls to the FastAPI backend.
 * Base URL is configurable via VITE_API_URL env var.
 */

// Normalize BASE URL: trim whitespace, strip trailing slashes, ensure valid endpoint
const rawBase = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8001/api').trim().replace(/\/+$/, '');
const BASE = rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`;

async function request(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body !== undefined) {
    opts.body = JSON.stringify(body);
  }
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const res = await fetch(`${BASE}${cleanPath}`, opts);
  const data = await res.json();
  if (!res.ok) {
    const msg = data?.detail || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

export const api = {
  health: () => request('GET', '/health'),

  chat: (payload) => request('POST', '/chat', payload),

  getKnowledgeBase: () => request('GET', '/knowledge-base'),
  getKBEntry: (id) => request('GET', `/knowledge-base/${id}`),

  getTickets: () => request('GET', '/tickets'),
  getTicket: (id) => request('GET', `/tickets/${id}`),

  getAudit: () => request('GET', '/audit'),

  getRequests: () => request('GET', '/requests'),
};
