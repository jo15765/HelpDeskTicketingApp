import { Router } from 'express';
import { randomUUID } from 'crypto';
import { authMiddleware, requireApproved, canApproveUsers } from '../middleware/auth.js';

const router = Router();

router.get('/', authMiddleware, (req, res) => {
  const db = req.db;
  const list = db.prepare(`
    SELECT u.id, u.email, u.display_name, u.role, u.approved, u.created_at,
           (SELECT GROUP_CONCAT(g.name) FROM user_groups ug JOIN groups g ON g.id = ug.group_id WHERE ug.user_id = u.id) as group_names
    FROM users u ORDER BY u.created_at DESC
  `).all();
  res.json({ users: list });
});

router.get('/pending', authMiddleware, (req, res) => {
  if (!canApproveUsers(req)) return res.status(403).json({ error: 'Forbidden' });
  const db = req.db;
  const list = db.prepare('SELECT * FROM users WHERE approved = 0 ORDER BY created_at DESC').all();
  res.json({ users: list });
});

router.post('/approve', authMiddleware, (req, res) => {
  if (!canApproveUsers(req)) return res.status(403).json({ error: 'Forbidden' });
  const db = req.db;
  const { userId, approved } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId required' });
  db.prepare('UPDATE users SET approved = ?, updated_at = datetime("now") WHERE id = ?').run(approved ? 1 : 0, userId);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  res.json({ user });
});

router.post('/:userId/groups', authMiddleware, requireApproved, (req, res) => {
  if (!canApproveUsers(req)) return res.status(403).json({ error: 'Forbidden' });
  const db = req.db;
  const { userId } = req.params;
  const { groupIds } = req.body;
  if (!Array.isArray(groupIds)) return res.status(400).json({ error: 'groupIds array required' });
  db.prepare('DELETE FROM user_groups WHERE user_id = ?').run(userId);
  const insert = db.prepare('INSERT INTO user_groups (user_id, group_id) VALUES (?, ?)');
  for (const gid of groupIds) {
    insert.run(userId, gid);
  }
  res.json({ ok: true });
});

router.get('/:id/groups', authMiddleware, (req, res) => {
  const db = req.db;
  const groups = db.prepare(
    'SELECT g.* FROM groups g JOIN user_groups ug ON ug.group_id = g.id WHERE ug.user_id = ?'
  ).all(req.params.id);
  res.json({ groups });
});

export default router;
