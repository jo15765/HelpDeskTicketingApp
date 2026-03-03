import db from '../db.js';

export function attachDb(req, res, next) {
  req.db = db;
  next();
}

export function authMiddleware(req, res, next) {
  const userId = req.headers['x-user-id'] || req.query.userId;
  if (!userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  const user = req.db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user) {
    return res.status(401).json({ error: 'User not found' });
  }
  req.user = user;
  req.userId = userId;
  next();
}

export function requireApproved(req, res, next) {
  if (!req.user.approved) {
    return res.status(403).json({ error: 'Account pending approval' });
  }
  next();
}

export function canApproveUsers(req) {
  const rows = req.db.prepare(
    `SELECT g.can_approve_users FROM user_groups ug
     JOIN groups g ON g.id = ug.group_id
     WHERE ug.user_id = ? AND g.can_approve_users = 1`
  ).all(req.userId);
  return rows.length > 0;
}
