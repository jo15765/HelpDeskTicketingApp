import { Router } from 'express';
import { authMiddleware, requireAdmin } from '../middleware/auth.js';
import { verifyAzureIdToken } from '../lib/azure.js';
import { presentUser } from '../lib/access.js';
import { createAccount, userCount } from '../lib/accounts.js';
import { stmt } from '../db.js';
import {
  createSession,
  hashPassword,
  revokeToken,
  verifyPassword,
  bearerToken,
} from '../lib/security.js';

const router = Router();

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function validEmail(email) {
  return email.length <= 320 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function passwordError(password) {
  if (!password || String(password).length < 8) return 'Password must be at least 8 characters';
  if (String(password).length > 200) return 'Password is too long';
  return '';
}

function readAccount(req) {
  const email = normalizeEmail(req.body.email);
  const displayName = String(req.body.displayName || '').trim();
  const password = req.body.password;
  if (!validEmail(email)) return { error: 'Valid email required' };
  const pwError = passwordError(password);
  if (pwError) return { error: pwError };
  if (displayName.length > 120) return { error: 'Name is too long' };
  return { email, displayName: displayName || email, password };
}

router.get('/setup', (req, res) => {
  res.json({ needsSetup: userCount(req.db) === 0 });
});

router.post('/setup', (req, res) => {
  if (userCount(req.db) !== 0) return res.status(409).json({ error: 'Administrator already exists' });
  const account = readAccount(req);
  if (account.error) return res.status(400).json({ error: account.error });
  const user = createAccount(req.db, { ...account, role: 'admin', active: true });
  res.status(201).json({ token: createSession(req.db, user.id), user: presentUser(user) });
});

router.post('/register', (req, res) => {
  if (userCount(req.db) === 0) return res.status(400).json({ error: 'Create the administrator account first' });
  const account = readAccount(req);
  if (account.error) return res.status(400).json({ error: account.error });
  const existing = stmt('SELECT id FROM users WHERE email = ?').get(account.email);
  if (existing) return res.status(409).json({ error: 'An account with that email already exists' });
  const user = createAccount(req.db, account);
  res.status(201).json({ token: createSession(req.db, user.id), user: presentUser(user) });
});

router.post('/login', (req, res) => {
  const email = normalizeEmail(req.body.email);
  const password = req.body.password || '';
  const user = stmt('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  res.json({ token: createSession(req.db, user.id), user: presentUser(user) });
});

router.post('/azure', async (req, res) => {
  if (userCount(req.db) === 0) return res.status(400).json({ error: 'Create the administrator account first' });
  const profile = await verifyAzureIdToken(req.body.idToken);
  let user = stmt('SELECT * FROM users WHERE azure_id = ? OR email = ?').get(profile.azureId, profile.email);
  if (!user) {
    user = createAccount(req.db, {
      email: profile.email,
      displayName: profile.name,
      azureId: profile.azureId,
    });
  } else if (!user.azure_id && profile.azureId) {
    stmt("UPDATE users SET azure_id = ?, display_name = COALESCE(display_name, ?), updated_at = datetime('now') WHERE id = ?")
      .run(profile.azureId, profile.name, user.id);
    user = stmt('SELECT * FROM users WHERE id = ?').get(user.id);
  }
  res.json({ token: createSession(req.db, user.id), user: presentUser(user) });
});

router.post('/logout', authMiddleware, (req, res) => {
  revokeToken(req.db, bearerToken(req));
  res.json({ ok: true });
});

router.get('/me', authMiddleware, (req, res) => {
  const user = presentUser(req.user);
  if (user.isAdmin) {
    user.waitingUsers = stmt(`
      SELECT COUNT(*) as c FROM users
      WHERE NOT (approved = 1 AND role IN ('admin', 'technician', 'reporter'))
    `).get().c;
  }
  res.json({ user });
});

router.post('/reset-password', authMiddleware, requireAdmin, (req, res) => {
  const { userId, newPassword } = req.body;
  const pwError = passwordError(newPassword);
  if (!userId || pwError) return res.status(400).json({ error: pwError || 'userId required' });
  const target = stmt('SELECT id FROM users WHERE id = ?').get(userId);
  if (!target) return res.status(404).json({ error: 'User not found' });
  stmt("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?")
    .run(hashPassword(newPassword), userId);
  stmt('DELETE FROM sessions WHERE user_id = ?').run(userId);
  res.json({ ok: true });
});

export default router;
