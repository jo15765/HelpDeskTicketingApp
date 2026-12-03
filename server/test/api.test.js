import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { after, test } from 'node:test';
import assert from 'node:assert/strict';

const dir = mkdtempSync(path.join(tmpdir(), 'helpdesk-'));
process.env.NODE_ENV = 'test';
process.env.HELPDESK_DB = path.join(dir, 'test.db');
process.env.AZURE_CLIENT_ID = '';

const { default: app } = await import('../index.js');
const server = app.listen(0);
await once(server, 'listening');
const base = `http://127.0.0.1:${server.address().port}`;

after(() => {
  server.close();
  rmSync(dir, { recursive: true, force: true });
});

async function api(pathname, { method = 'GET', token, body, headers = {} } = {}) {
  const res = await fetch(`${base}${pathname}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test('roles, setup, and ticket visibility', async () => {
  const setupState = await api('/api/auth/setup');
  assert.equal(setupState.data.needsSetup, true);

  const early = await api('/api/auth/register', {
    method: 'POST',
    body: { email: 'early@example.com', password: 'correct-horse' },
  });
  assert.equal(early.status, 400);

  const admin = await api('/api/auth/setup', {
    method: 'POST',
    body: { email: 'admin@example.com', displayName: 'Ada Admin', password: 'correct-horse' },
  });
  assert.equal(admin.status, 201);
  assert.equal(admin.data.user.isAdmin, true);
  const adminToken = admin.data.token;
  const adminId = admin.data.user.id;

  const again = await api('/api/auth/setup');
  assert.equal(again.data.needsSetup, false);

  const created = await api('/api/tickets', {
    method: 'POST',
    token: adminToken,
    body: { title: 'Network outage', priority: 'high' },
  });
  assert.equal(created.status, 201);

  const registered = await api('/api/auth/register', {
    method: 'POST',
    body: { email: 'new@example.com', displayName: 'New Person', password: 'another-pass' },
  });
  assert.equal(registered.status, 201);
  assert.equal(registered.data.user.active, false);
  const newToken = registered.data.token;
  const newId = registered.data.user.id;

  assert.equal((await api('/api/tickets', { token: newToken })).status, 403);
  assert.equal((await api('/api/users', { token: newToken })).status, 403);
  assert.equal((await api('/api/paychex/companies', { token: newToken })).status, 403);

  const reporter = await api(`/api/users/${newId}`, {
    method: 'PATCH',
    token: adminToken,
    body: { role: 'reporter', active: true },
  });
  assert.equal(reporter.data.user.role, 'reporter');
  assert.equal(reporter.data.user.active, true);

  const reporterList = await api('/api/tickets', { token: newToken });
  assert.equal(reporterList.data.tickets.length, 0);

  const own = await api('/api/tickets', {
    method: 'POST',
    token: newToken,
    body: { title: 'Need a mouse' },
  });
  assert.equal(own.status, 201);
  assert.equal((await api('/api/tickets', { token: newToken })).data.tickets.length, 1);
  assert.equal((await api(`/api/tickets/${created.data.ticket.id}`, { token: newToken })).status, 404);
  assert.equal((await api(`/api/tickets/${own.data.ticket.id}`, {
    method: 'PATCH',
    token: newToken,
    body: { status: 'closed' },
  })).status, 403);

  const technician = await api(`/api/users/${newId}`, {
    method: 'PATCH',
    token: adminToken,
    body: { role: 'technician', active: true },
  });
  assert.equal(technician.data.user.canViewAllTickets, true);
  assert.equal((await api('/api/tickets', { token: newToken })).data.tickets.length, 2);
  assert.equal((await api('/api/users', { token: newToken })).status, 403);
  assert.equal((await api('/api/paychex/companies', { token: newToken })).status, 403);

  const demote = await api(`/api/users/${adminId}`, {
    method: 'PATCH',
    token: adminToken,
    body: { role: 'reporter' },
  });
  assert.equal(demote.status, 400);

  const reset = await api('/api/auth/reset-password', {
    method: 'POST',
    token: adminToken,
    body: { userId: newId, newPassword: 'reset-pass-1' },
  });
  assert.equal(reset.status, 200);
  assert.equal((await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'new@example.com', password: 'another-pass' },
  })).status, 401);
  const relogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'new@example.com', password: 'reset-pass-1' },
  });
  assert.equal(relogin.status, 200);
  assert.equal(relogin.data.user.role, 'technician');
});
