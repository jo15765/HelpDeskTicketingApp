import { Router } from 'express';
import { randomUUID } from 'crypto';
import { authMiddleware } from '../middleware/auth.js';
import { isAdmin } from '../lib/access.js';

const router = Router();

router.get('/', authMiddleware, (req, res) => {
  const list = req.db.prepare('SELECT * FROM groups ORDER BY name').all();
  res.json({ groups: list });
});

router.post('/', authMiddleware, (req, res) => {
  if (!isAdmin(req.user)) return res.status(403).json({ error: 'Administrators only' });
  const { name, canApproveUsers: cap, description } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const id = randomUUID();
  try {
    req.db.prepare(
      'INSERT INTO groups (id, name, can_approve_users, description) VALUES (?, ?, ?, ?)'
    ).run(id, name.trim(), cap ? 1 : 0, description || null);
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'A group with that name already exists' });
    }
    throw err;
  }
  const group = req.db.prepare('SELECT * FROM groups WHERE id = ?').get(id);
  res.status(201).json({ group });
});

router.put('/:id', authMiddleware, (req, res) => {
  if (!isAdmin(req.user)) return res.status(403).json({ error: 'Administrators only' });
  const { name, can_approve_users, description } = req.body;
  const g = req.db.prepare('SELECT * FROM groups WHERE id = ?').get(req.params.id);
  if (!g) return res.status(404).json({ error: 'Group not found' });
  req.db.prepare(
    'UPDATE groups SET name = ?, can_approve_users = ?, description = ? WHERE id = ?'
  ).run(name ?? g.name, can_approve_users !== undefined ? (can_approve_users ? 1 : 0) : g.can_approve_users, description ?? g.description, req.params.id);
  const group = req.db.prepare('SELECT * FROM groups WHERE id = ?').get(req.params.id);
  res.json({ group });
});

export default router;
