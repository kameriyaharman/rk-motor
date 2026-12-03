// Tiny API client. Token lives in localStorage so the user stays logged in.
export const API_URL = (import.meta.env.VITE_API_URL || window.BKM_API_URL || '/api').replace(/\/$/, '');

const KEY = window.BKM_TOKEN_KEY || 'bkm_token';
let token = localStorage.getItem(KEY);
let onLogout = () => {};
export const setLogoutHandler = (fn) => { onLogout = fn; };
export const setToken = (t) => { token = t; t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); };
export const hasToken = () => !!token;

export async function api(path, { method = 'GET', body, query, form } = {}) {
  const url = new URL(API_URL + '/' + path.replace(/^\//, ''), window.location.href);
  if (query) Object.entries(query).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '' && v !== 'All') url.searchParams.set(k, v); });
  const headers = {};
  if (token) { headers.Authorization = 'Bearer ' + token; headers['X-Auth-Token'] = token; }
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  let res;
  try {
    res = await fetch(url, { method, headers, body: payload });
  } catch {
    throw new Error('No internet / server not reachable');
  }
  const data = await res.json().catch(() => ({ error: 'Unexpected server response' }));
  if (res.status === 401 && path !== 'auth/login') { setToken(null); onLogout(); }
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}
