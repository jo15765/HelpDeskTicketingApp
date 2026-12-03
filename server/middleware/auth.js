import { bearerToken, userFromToken } from '../lib/security.js';
import { isActive, isAdmin } from '../lib/access.js';

export function attachDb(req, res, next) {
  req.db = req.app.locals.db;
  next();
}

export function authMiddleware(req, res, next) {
  const user = userFromToken(req.db, bearerToken(req));
  if (!user) return res.status(401).json({ error: 'Not authenticated' });
  req.user = user;
  req.userId = user.id;
  next();
}

export function requireActive(req, res, next) {
  if (!isActive(req.user)) return res.status(403).json({ error: 'Account is not active' });
  next();
}

export function requireAdmin(req, res, next) {
  if (!isAdmin(req.user)) return res.status(403).json({ error: 'Administrators only' });
  next();
}
