import { Router } from 'express';
import { randomUUID } from 'crypto';
import { authMiddleware, requireApproved, canApproveUsers } from '../middleware/auth.js';

const router = Router();

router.get('/', authMiddleware, (req, res) => {
  const list = req.db.prepare('SELECT * FROM groups ORDER BY name').all();
  res.json({ groups: list });
});

router.post('/', authMiddleware, (req, res) => {
  if (!canApproveUsers(req)) return res.status(403).json({ error: 'Forbidden' });
  const { name, canApproveUsers: cap, description } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const id = randomUUID();
  req.db.prepare(
    'INSERT INTO groups (id, name, can_approve_users, description) VALUES (?, ?, ?, ?)'
  ).run(id, name, cap ? 1 : 0, description || null);
  const group = req.db.prepare('SELECT * FROM groups WHERE id = ?').get(id);
  res.status(201).json({ group });
});

router.put('/:id', authMiddleware, (req, res) => {
  if (!canApproveUsers(req)) return res.status(403).json({ error: 'Forbidden' });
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
