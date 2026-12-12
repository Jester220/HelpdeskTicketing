const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_STORAGE_KEY = 'deskflow_jwt_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request(endpoint, options = {}) {
  const { headers = {}, auth = false, ...rest } = options;
  const finalHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (auth) {
    const token = getStoredToken();
    if (token) {
      finalHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: finalHeaders,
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

export function registerUser(payload) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginUser(payload) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchCurrentUser(customToken) {
  const headers = customToken ? { Authorization: `Bearer ${customToken}` } : {};
  return request('/auth/me', {
    auth: !customToken,
    headers,
  });
}

export function requestPasswordReset(email) {
  return request('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export function validateResetToken(token) {
  return request(`/auth/reset-password/validate?token=${encodeURIComponent(token)}`);
}

export function resetPassword(payload) {
  return request('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchTickets(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      const trimmed = String(value).trim();
      if (trimmed && trimmed !== 'all') {
        params.set(key, trimmed);
      }
    }
  });
  const qs = params.toString();
  return request(`/tickets${qs ? `?${qs}` : ''}`, {
    auth: true,
  });
}

export function fetchTicketById(ticketId) {
  return request(`/tickets/${encodeURIComponent(ticketId)}`, {
    auth: true,
  });
}

export function createTicket(payload) {
  return request('/tickets', {
    method: 'POST',
    auth: true,
    body: JSON.stringify(payload),
  });
}
