import { Router } from 'express';
import { authMiddleware, requireAdmin } from '../middleware/auth.js';
import { randomUUID } from 'crypto';

const router = Router();

router.post('/import-users', authMiddleware, requireAdmin, (req, res) => {
  const { users } = req.body;
  if (!Array.isArray(users) || !users.length) {
    return res.status(400).json({ error: 'users array required' });
  }
  const insertUser = req.db.prepare(
    `INSERT OR IGNORE INTO users (id, email, display_name, azure_id, role, approved) VALUES (?, ?, ?, ?, NULL, 0)`
  );
  const importUsers = req.db.transaction((rows) => {
    const inserted = [];
    for (const row of rows) {
      const email = String(row.mail || row.userPrincipalName || row.email || '').trim().toLowerCase();
      if (!email) continue;
      const id = row.id || randomUUID();
      const displayName = row.displayName || row.display_name || email;
      insertUser.run(id, email, displayName, row.id || row.azureId || null);
      inserted.push({ id, email, displayName });
    }
    return inserted;
  });
  const inserted = importUsers(users);
  res.json({ imported: inserted.length, users: inserted });
});

export default router;
