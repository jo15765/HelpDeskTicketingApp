const API = '/api';
const TOKEN_KEY = 'helpdesk_token';

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function headers() {
  const h = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function request(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: { ...headers(), ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export function getSetup() {
  return request('/auth/setup');
}

export function setup({ email, displayName, password }) {
  return request('/auth/setup', {
    method: 'POST',
    body: JSON.stringify({ email, displayName, password }),
  });
}

export function register({ email, displayName, password }) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, displayName, password }),
  });
}

export function login({ email, password }) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function azureLogin(idToken) {
  return request('/auth/azure', {
    method: 'POST',
    body: JSON.stringify({ idToken }),
  });
}

export function logout() {
  return request('/auth/logout', { method: 'POST' });
}

export function getMe() {
  return request('/auth/me');
}

export function getUsers() {
  return request('/users');
}

export function getAssignees() {
  return request('/users/assignees');
}

export function updateUserAccess(userId, body) {
  return request(`/users/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export function resetPassword(targetUserId, newPassword) {
  return request('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ userId: targetUserId, newPassword }),
  });
}

export function getTickets(params = {}) {
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') q.set(key, value);
  }
  const query = q.toString();
  return request(`/tickets${query ? `?${query}` : ''}`);
}

export function getTicketStats() {
  return request('/tickets/stats');
}

export function searchTickets(q) {
  return request(`/tickets/search?q=${encodeURIComponent(q)}`);
}

export function getTicket(ticketId) {
  return request(`/tickets/${ticketId}`);
}

export function createTicket(body) {
  return request('/tickets', { method: 'POST', body: JSON.stringify(body) });
}

export function updateTicket(ticketId, body) {
  return request(`/tickets/${ticketId}`, { method: 'PATCH', body: JSON.stringify(body) });
}

export function addComment(ticketId, content) {
  return request(`/tickets/${ticketId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

export function getSettings() {
  return request('/settings');
}

export function savePaychexSettings(body) {
  return request('/settings/paychex', { method: 'POST', body: JSON.stringify(body) });
}

export function saveEmailJSSettings(body) {
  return request('/settings/emailjs', { method: 'POST', body: JSON.stringify(body) });
}

export function getEmailJSConfig() {
  return request('/settings/emailjs-config');
}

export function getPaychexCompanies() {
  return request('/paychex/companies');
}

export function getPaychexWorkers(companyId) {
  return request(`/paychex/workers?companyId=${encodeURIComponent(companyId)}`);
}

export function importAzureUsers(users) {
  return request('/azure/import-users', {
    method: 'POST',
    body: JSON.stringify({ users }),
  });
}
