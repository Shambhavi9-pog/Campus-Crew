const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(err.detail || err.error || 'API request failed');
  }
  return res.json();
}

export const api = {
  getState: () => request('/state'),
  simulate: (payload) =>
    request('/simulate', { method: 'POST', body: JSON.stringify(payload) }),
  selectPlan: (planId) =>
    request(`/recovery/${planId}/select`, { method: 'POST' }),
  approvePlan: (planId) =>
    request(`/recovery/${planId}/approve`, { method: 'POST' }),
  applyPlan: (planId) =>
    request(`/recovery/${planId}/apply`, { method: 'POST' }),
  reset: (mode = 'nominal') =>
    request(`/reset?mode=${mode}`, { method: 'POST' }),
  updateSettings: (payload) =>
    request('/settings', { method: 'PUT', body: JSON.stringify(payload) })
};
