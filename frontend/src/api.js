const apiRequest = async (path, { method = 'GET', body, token } = {}) => {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
};

export const registerAccount = ({ email, password }) =>
  apiRequest('/api/auth/register', { method: 'POST', body: { email, password } });

export const loginAccount = ({ email, password }) =>
  apiRequest('/api/auth/login', { method: 'POST', body: { email, password } });

export const fetchMe = (token) => apiRequest('/api/auth/me', { token });

export const updateProfile = (token, { name, displayName }) =>
  apiRequest('/api/auth/profile', {
    method: 'PUT',
    body: { name, displayName },
    token,
  });

export const searchChannels = (token, query = '', scope = 'all') => {
  const params = new URLSearchParams();
  if (scope) params.set('scope', scope);
  if (query.trim()) params.set('q', query.trim());
  const qs = params.toString();
  return apiRequest(`/api/channels${qs ? `?${qs}` : ''}`, { token });
};

export const createChannel = (token, { name, description }) =>
  apiRequest('/api/channels', {
    method: 'POST',
    body: { name, description },
    token,
  });

export const joinChannelByKey = (token, joinKey) =>
  apiRequest('/api/channels/join', {
    method: 'POST',
    body: { joinKey },
    token,
  });
