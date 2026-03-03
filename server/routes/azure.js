import { Router } from 'express';
import { authMiddleware, requireApproved, canApproveUsers } from '../middleware/auth.js';
import { randomUUID } from 'crypto';

const router = Router();

router.post('/import-users', authMiddleware, async (req, res) => {
  if (!canApproveUsers(req)) return res.status(403).json({ error: 'Forbidden' });
  const db = req.db;
  const { users } = req.body;
  if (!Array.isArray(users) || !users.length) {
    return res.status(400).json({ error: 'users array required' });
  }
  const inserted = [];
  const insertUser = db.prepare(
    `INSERT OR IGNORE INTO users (id, email, display_name, azure_id, role, approved) VALUES (?, ?, ?, ?, ?, 1)`
  );
  const getGroup = db.prepare('SELECT id FROM groups WHERE name = ?');
  const insertUG = db.prepare('INSERT OR IGNORE INTO user_groups (user_id, group_id) VALUES (?, ?)');
  for (const u of users) {
    const id = u.id || randomUUID();
    const email = u.mail || u.userPrincipalName || u.email;
    if (!email) continue;
    const displayName = u.displayName || u.display_name || email;
    const azureId = u.id || u.azureId;
    const role = (u.role || u.jobTitle || 'user').toLowerCase().includes('front') ? 'frontend' : 'backend';
    insertUser.run(id, email, displayName, azureId, role);
    const groupRow = getGroup.get(role === 'frontend' ? 'Frontend' : 'Backend');
    if (groupRow) insertUG.run(id, groupRow.id);
    inserted.push({ id, email, displayName, role });
  }
  res.json({ imported: inserted.length, users: inserted });
});

export default router;
