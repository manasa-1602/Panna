// In-memory JWT token storage (never persisted in localStorage or sessionStorage)
let authToken = null;

export function setAuthToken(token) {
  authToken = token || null;
}

export function getAuthToken() {
  return authToken;
}

const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'PannaApp',
    ...(options.headers || {}),
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const message = data?.error || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const authApi = {
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
};

export const dashboardApi = {
  getStats: (today) => {
    const query = today ? `?today=${encodeURIComponent(today)}` : '';
    return request(`/dashboard/stats${query}`);
  },
};

export const assignmentsApi = {
  list: (params = {}) => {
    const searchParams = new URLSearchParams();
    if (params.status && params.status !== 'All') searchParams.set('status', params.status);
    if (params.priority && params.priority !== 'All') searchParams.set('priority', params.priority);
    if (params.search) searchParams.set('search', params.search);
    const qs = searchParams.toString();
    return request(`/assignments${qs ? `?${qs}` : ''}`);
  },
  create: (payload) =>
    request('/assignments', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    request(`/assignments/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id) => request(`/assignments/${id}`, { method: 'DELETE' }),
};

export const resourcesApi = {
  list: (params = {}) => {
    const searchParams = new URLSearchParams();
    if (params.subject && params.subject !== 'All') searchParams.set('subject', params.subject);
    if (params.search) searchParams.set('search', params.search);
    const qs = searchParams.toString();
    return request(`/resources${qs ? `?${qs}` : ''}`);
  },
  create: (payload) =>
    request('/resources', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    request(`/resources/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id) => request(`/resources/${id}`, { method: 'DELETE' }),
};

export const sessionsApi = {
  list: (params = {}) => {
    const searchParams = new URLSearchParams();
    if (params.filter && params.filter !== 'all') searchParams.set('filter', params.filter);
    if (params.search) searchParams.set('search', params.search);
    if (params.today) searchParams.set('today', params.today);
    const qs = searchParams.toString();
    return request(`/sessions${qs ? `?${qs}` : ''}`);
  },
  create: (payload) =>
    request('/sessions', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    request(`/sessions/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id) => request(`/sessions/${id}`, { method: 'DELETE' }),
};
