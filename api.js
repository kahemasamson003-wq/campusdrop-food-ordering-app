// CampusDrop — shared API client + small utilities used across every page

const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('campusdrop_token');
}

function setToken(token) {
  if (token) localStorage.setItem('campusdrop_token', token);
  else localStorage.removeItem('campusdrop_token');
}

function getCachedUser() {
  const raw = localStorage.getItem('campusdrop_user');
  return raw ? JSON.parse(raw) : null;
}

function setCachedUser(user) {
  if (user) localStorage.setItem('campusdrop_user', JSON.stringify(user));
  else localStorage.removeItem('campusdrop_user');
}

async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = {};
  try { data = await res.json(); } catch (e) { /* no body */ }

  if (!res.ok) {
    if (res.status === 401 && auth) {
      setToken(null);
      setCachedUser(null);
    }
    throw new Error(data.error || 'Something went wrong. Please try again.');
  }
  return data;
}

function showToast(message) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function money(n) {
  return Number(n).toFixed(2);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function starString(rating) {
  const full = Math.round(rating);
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}

function formatStatus(status) {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(iso) {
  const d = new Date(iso.replace(' ', 'T') + 'Z');
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
