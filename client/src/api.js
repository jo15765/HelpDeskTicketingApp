const API = '/api';

function headers(userId) {
  const h = { 'Content-Type': 'application/json' };
  if (userId) h['X-User-Id'] = userId;
  return h;
}

export async function register({ email, displayName, azureId }) {
  const res = await fetch(`${API}/auth/register`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ email, displayName, azureId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Register failed');
  return data;
}

export async function getMe(userId) {
  const res = await fetch(`${API}/auth/me`, { headers: headers(userId) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Not authenticated');
  return data;
}

export async function getUsers(userId) {
  const res = await fetch(`${API}/users`, { headers: headers(userId) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to load users');
  return data;
}

export async function getPendingUsers(userId) {
  const res = await fetch(`${API}/users/pending`, { headers: headers(userId) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed');
  return data;
}

export async function getGroupsForUser(userId, targetUserId) {
  const res = await fetch(`${API}/users/${targetUserId}/groups`, { headers: headers(userId) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed');
  return data;
}

export async function approveUser(userId, targetUserId, approved) {
  const res = await fetch(`${API}/users/approve`, {
    method: 'POST',
    headers: headers(userId),
    body: JSON.stringify({ userId: targetUserId, approved }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed');
  return data;
}

export async function setUserGroups(userId, targetUserId, groupIds) {
  const res = await fetch(`${API}/users/${targetUserId}/groups`, {
    method: 'POST',
    headers: headers(userId),
    body: JSON.stringify({ groupIds }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Failed');
  }
}

export async function resetPassword(userId, targetUserId, newPassword) {
  const res = await fetch(`${API}/auth/reset-password`, {
    method: 'POST',
    headers: headers(userId),
    body: JSON.stringify({ userId: targetUserId, newPassword }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Failed');
  }
}

export async function getGroups(userId) {
  const res = await fetch(`${API}/groups`, { headers: headers(userId) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed');
  return data;
}

export async function getTickets(userId, params = {}) {
  const q = new URLSearchParams(params).toString();
  const res = await fetch(`${API}/tickets${q ? `?${q}` : ''}`, { headers: headers(userId) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed');
  return data;
}

export async function searchTickets(userId, q) {
  const res = await fetch(`${API}/tickets/search?q=${encodeURIComponent(q)}`, { headers: headers(userId) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed');
  return data;
}

export async function getTicket(userId, ticketId) {
  const res = await fetch(`${API}/tickets/${ticketId}`, { headers: headers(userId) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed');
  return data;
}

export async function createTicket(userId, body) {
  const res = await fetch(`${API}/tickets`, {
    method: 'POST',
    headers: headers(userId),
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed');
  return data;
}

export async function updateTicket(userId, ticketId, body) {
  const res = await fetch(`${API}/tickets/${ticketId}`, {
    method: 'PATCH',
    headers: headers(userId),
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed');
  return data;
}

export async function addComment(userId, ticketId, content) {
  const res = await fetch(`${API}/tickets/${ticketId}/comments`, {
    method: 'POST',
    headers: headers(userId),
    body: JSON.stringify({ content }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed');
  return data;
}

export async function getSettings(userId) {
  const res = await fetch(`${API}/settings`, { headers: headers(userId) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed');
  return data;
}

export async function savePaychexSettings(userId, { apiKey, apiSecret }) {
  const res = await fetch(`${API}/settings/paychex`, {
    method: 'POST',
    headers: headers(userId),
    body: JSON.stringify({ apiKey, apiSecret }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Failed');
  }
}

export async function saveEmailJSSettings(userId, { serviceId, templateId, publicKey }) {
  const res = await fetch(`${API}/settings/emailjs`, {
    method: 'POST',
    headers: headers(userId),
    body: JSON.stringify({ serviceId, templateId, publicKey }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Failed');
  }
}

export async function getEmailJSPublicKey(userId) {
  const res = await fetch(`${API}/settings/emailjs-public-key`, { headers: headers(userId) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed');
  return data.publicKey;
}

export async function getEmailJSConfig(userId) {
  const res = await fetch(`${API}/settings/emailjs-config`, { headers: headers(userId) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed');
  return data;
}

export async function getPaychexCompanies(userId) {
  const res = await fetch(`${API}/paychex/companies`, { headers: headers(userId) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || data.message || 'Failed');
  return data;
}

export async function getPaychexWorkers(userId, companyId) {
  const res = await fetch(`${API}/paychex/workers?companyId=${encodeURIComponent(companyId)}`, { headers: headers(userId) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || data.message || 'Failed');
  return data;
}

export async function importAzureUsers(userId, users) {
  const res = await fetch(`${API}/azure/import-users`, {
    method: 'POST',
    headers: headers(userId),
    body: JSON.stringify({ users }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Import failed');
  return data;
}
