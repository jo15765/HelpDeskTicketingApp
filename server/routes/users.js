import { Router } from 'express';
import { authMiddleware, requireActive, requireAdmin } from '../middleware/auth.js';
import { ROLES, presentUser } from '../lib/access.js';
import { stmt } from '../db.js';

const router = Router();

router.use(authMiddleware);

router.get('/assignees', requireActive, (req, res) => {
  const users = stmt(`
    SELECT id, email, display_name, role
    FROM users
    WHERE approved = 1 AND role IN ('admin', 'technician')
    ORDER BY display_name
  `).all();
  res.json({ users });
});

router.use(requireAdmin);

router.get('/', (req, res) => {
  const users = stmt(`
    SELECT id, email, display_name, role, approved, created_at
    FROM users
    ORDER BY created_at DESC
  `).all().map((user) => presentUser(user));
  res.json({ users });
});

router.patch('/:id', (req, res) => {
  const target = stmt('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found' });

  let nextRole = target.role;
  if (req.body.role !== undefined) {
    if (req.body.role === null || req.body.role === '') nextRole = null;
    else if (!ROLES.includes(req.body.role)) return res.status(400).json({ error: 'Unknown group' });
    else nextRole = req.body.role;
  }

  const nextActive = req.body.active === undefined ? Number(target.approved) : (req.body.active ? 1 : 0);
  if (nextActive === 1 && !ROLES.includes(nextRole)) {
    return res.status(400).json({ error: 'Choose a group before activating this user' });
  }

  const wasAdmin = target.role === 'admin' && Number(target.approved) === 1;
  const staysAdmin = nextRole === 'admin' && nextActive === 1;
  if (wasAdmin && !staysAdmin) {
    const others = stmt(`
      SELECT COUNT(*) as c FROM users
      WHERE role = 'admin' AND approved = 1 AND id != ?
    `).get(target.id).c;
    if (others === 0) return res.status(400).json({ error: 'The last active administrator cannot be changed' });
  }

  stmt("UPDATE users SET role = ?, approved = ?, updated_at = datetime('now') WHERE id = ?")
    .run(nextRole, nextActive, target.id);
  if (nextActive !== 1) stmt('DELETE FROM sessions WHERE user_id = ?').run(target.id);

  res.json({ user: presentUser(stmt('SELECT * FROM users WHERE id = ?').get(target.id)) });
});

export default router;
