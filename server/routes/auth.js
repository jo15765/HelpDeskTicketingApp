import { Router } from 'express';
import { randomUUID } from 'crypto';
import { authMiddleware, requireApproved, canApproveUsers } from '../middleware/auth.js';

const router = Router();

router.post('/register', (req, res) => {
  const db = req.db;
  const { email, displayName, azureId } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email required' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.json({ user: existing, alreadyRegistered: true });
  }
  const count = db.prepare('SELECT COUNT(*) as c FROM users').get();
  const isFirst = count && count.c === 0;
  const id = randomUUID();
  db.prepare(
    `INSERT INTO users (id, email, display_name, azure_id, approved) VALUES (?, ?, ?, ?, ?)`
  ).run(id, email, displayName || email, azureId || null, isFirst ? 1 : 0);
  if (isFirst) {
    const admins = db.prepare('SELECT id FROM groups WHERE can_approve_users = 1 LIMIT 1').get();
    if (admins) db.prepare('INSERT INTO user_groups (user_id, group_id) VALUES (?, ?)').run(id, admins.id);
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  res.status(201).json({ user });
});

router.get('/me', authMiddleware, (req, res) => {
  const db = req.db;
  const user = { ...req.user };
  delete user.password_hash;
  const groups = db.prepare(
    `SELECT g.id, g.name, g.can_approve_users FROM groups g
     JOIN user_groups ug ON ug.group_id = g.id WHERE ug.user_id = ?`
  ).all(req.userId);
  user.groups = groups;
  user.canApproveUsers = canApproveUsers(req);
  res.json({ user });
});

router.post('/reset-password', authMiddleware, (req, res) => {
  if (!canApproveUsers(req)) {
    return res.status(403).json({ error: 'Not allowed to reset passwords' });
  }
  const db = req.db;
  const { userId, newPassword } = req.body;
  if (!userId || !newPassword) {
    return res.status(400).json({ error: 'userId and newPassword required' });
  }
  const hashed = Buffer.from(newPassword, 'utf-8').toString('base64');
  db.prepare('UPDATE users SET password_hash = ?, updated_at = datetime("now") WHERE id = ?').run(hashed, userId);
  res.json({ ok: true });
});

export default router;
