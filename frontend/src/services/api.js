const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(endpoint, options = {}) {
  const { headers = {}, ...rest } = options;
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    ...rest,
  });

  const data = await response.json().catch(() => ({}));
  return {
    ok: response.ok,
    status: response.status,
    data,
  };
}

export function fetchHealthStatus() {
  return request('/health');
}

export function fetchCurrentUser(userId) {
  const headers = {};
  if (userId !== undefined && userId !== null && String(userId).trim() !== '') {
    headers['x-user-id'] = String(userId).trim();
  }
  return request('/auth/me', { headers });
}
