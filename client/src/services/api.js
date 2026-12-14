const USER_TOKEN_KEY = 'tbs_user_token';
const ADMIN_TOKEN_KEY = 'tbs_admin_token';

export async function apiRequest(path, { method = 'GET', body = null, auth = 'none', isFormData = false } = {}) {
  const headers = {};
  if (!isFormData && body !== null) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth === 'user') {
    const token = localStorage.getItem(USER_TOKEN_KEY);
    if (token) headers.Authorization = `Bearer ${token}`;
  } else if (auth === 'admin') {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    if (token) headers.Authorization = `Bearer ${token}`;
  } else if (auth === 'either') {
    const token = localStorage.getItem(USER_TOKEN_KEY) || localStorage.getItem(ADMIN_TOKEN_KEY);
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    method,
    headers,
    body: body === null ? undefined : isFormData ? body : JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({ ok: false, error: 'Invalid server response' }));
  if (!res.ok || data.ok === false) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
