import { Router } from 'express';
import { randomUUID } from 'crypto';
import { authMiddleware, requireActive } from '../middleware/auth.js';
import { canViewAllTickets, ticketVisibility } from '../lib/access.js';

const router = Router();
const STATUSES = ['open', 'in_progress', 'closed'];
const PRIORITIES = ['low', 'normal', 'high', 'urgent'];

const ticketSelect = `
  SELECT t.*, u.display_name as creator_name, a.display_name as assignee_name, g.name as group_name
  FROM tickets t
  LEFT JOIN users u ON u.id = t.creator_id
  LEFT JOIN users a ON a.id = t.assignee_id
  LEFT JOIN groups g ON g.id = t.group_id
`;

function likePattern(value) {
  return `%${String(value).replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

function clampLimit(value, fallback = 100) {
  const parsed = parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, 200);
}

function assertAssignee(db, assigneeId) {
  if (!assigneeId) return null;
  const user = db.prepare('SELECT id FROM users WHERE id = ? AND approved = 1').get(assigneeId);
  if (!user) {
    const err = new Error('Assignee not found');
    err.status = 400;
    throw err;
  }
  return assigneeId;
}

function assertGroup(db, groupId) {
  if (!groupId) return null;
  const group = db.prepare('SELECT id FROM groups WHERE id = ?').get(groupId);
  if (!group) {
    const err = new Error('Group not found');
    err.status = 400;
    throw err;
  }
  return groupId;
}

router.get('/stats', authMiddleware, requireActive, (req, res) => {
  const db = req.db;
  const scope = ticketVisibility(req.user);
  const rows = db.prepare(`SELECT status, COUNT(*) as count FROM tickets t WHERE ${scope.clause} GROUP BY status`).all(...scope.params);
  const counts = { open: 0, in_progress: 0, closed: 0 };
  for (const row of rows) {
    if (row.status in counts) counts[row.status] = row.count;
  }
  const priorities = db.prepare(
    `SELECT priority, COUNT(*) as count FROM tickets t WHERE status != 'closed' AND ${scope.clause} GROUP BY priority`
  ).all(...scope.params);
  const recent = db.prepare(`${ticketSelect} WHERE ${scope.clause} ORDER BY t.created_at DESC LIMIT 8`).all(...scope.params);
  const mine = db.prepare(
    `SELECT COUNT(*) as count FROM tickets t
     WHERE status != 'closed' AND (t.creator_id = ? OR t.assignee_id = ?) AND ${scope.clause}`
  ).get(req.userId, req.userId, ...scope.params);
  res.json({ counts, priorities, recent, mineOpen: mine.count });
});

router.get('/', authMiddleware, requireActive, (req, res) => {
  const db = req.db;
  const { status, q, priority, mine } = req.query;
  const scope = ticketVisibility(req.user);
  let sql = `${ticketSelect} WHERE ${scope.clause}`;
  const params = [...scope.params];
  if (status) {
    if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
    sql += ' AND t.status = ?';
    params.push(status);
  }
  if (priority) {
    if (!PRIORITIES.includes(priority)) return res.status(400).json({ error: 'Invalid priority' });
    sql += ' AND t.priority = ?';
    params.push(priority);
  }
  if (mine === '1') {
    sql += ' AND (t.creator_id = ? OR t.assignee_id = ?)';
    params.push(req.userId, req.userId);
  }
  if (q) {
    sql += ` AND (t.title LIKE ? ESCAPE '\\' OR t.description LIKE ? ESCAPE '\\')`;
    const like = likePattern(q);
    params.push(like, like);
  }
  sql += ' ORDER BY t.created_at DESC LIMIT ?';
  params.push(clampLimit(req.query.limit));
  res.json({ tickets: db.prepare(sql).all(...params) });
});

router.get('/search', authMiddleware, requireActive, (req, res) => {
  const db = req.db;
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ tickets: [], comments: [] });
  if (q.length > 200) return res.status(400).json({ error: 'Search is too long' });
  const like = likePattern(q);
  const scope = ticketVisibility(req.user);
  const tickets = db.prepare(`
    ${ticketSelect}
    WHERE (t.title LIKE ? ESCAPE '\\' OR t.description LIKE ? ESCAPE '\\') AND ${scope.clause}
    ORDER BY t.created_at DESC LIMIT 50
  `).all(like, like, ...scope.params);
  const comments = db.prepare(`
    SELECT c.*, u.display_name as user_name, t.title as ticket_title, t.id as ticket_id
    FROM comments c
    JOIN users u ON u.id = c.user_id
    JOIN tickets t ON t.id = c.ticket_id
    WHERE c.content LIKE ? ESCAPE '\\' AND ${scope.clause}
    ORDER BY c.created_at DESC LIMIT 50
  `).all(like, ...scope.params);
  res.json({ tickets, comments });
});

router.get('/:id', authMiddleware, requireActive, (req, res) => {
  const scope = ticketVisibility(req.user);
  const ticket = req.db.prepare(`${ticketSelect} WHERE t.id = ? AND ${scope.clause}`).get(req.params.id, ...scope.params);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  const comments = req.db.prepare(`
    SELECT c.*, u.display_name as user_name FROM comments c
    JOIN users u ON u.id = c.user_id WHERE c.ticket_id = ? ORDER BY c.created_at ASC
  `).all(req.params.id);
  res.json({ ticket, comments });
});

router.post('/', authMiddleware, requireActive, (req, res) => {
  const db = req.db;
  const title = String(req.body.title || '').trim();
  const description = String(req.body.description || '');
  const priority = req.body.priority || 'normal';
  if (!title) return res.status(400).json({ error: 'Title required' });
  if (title.length > 200) return res.status(400).json({ error: 'Title is too long' });
  if (description.length > 10000) return res.status(400).json({ error: 'Description is too long' });
  if (!PRIORITIES.includes(priority)) return res.status(400).json({ error: 'Invalid priority' });
  let assigneeId;
  let groupId;
  try {
    assigneeId = assertAssignee(db, req.body.assigneeId || null);
    groupId = assertGroup(db, req.body.groupId || null);
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message });
  }
  const id = randomUUID();
  db.prepare(`
    INSERT INTO tickets (id, title, description, creator_id, assignee_id, group_id, status, priority, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'open', ?, datetime('now'))
  `).run(id, title, description, req.userId, assigneeId, groupId, priority);
  const ticket = db.prepare(`${ticketSelect} WHERE t.id = ?`).get(id);
  res.status(201).json({ ticket });
});

router.patch('/:id', authMiddleware, requireActive, (req, res) => {
  if (!canViewAllTickets(req.user)) return res.status(403).json({ error: 'Only technicians and administrators can update tickets' });
  const db = req.db;
  const { status, assigneeId, groupId, title, description, priority } = req.body;
  const existing = db.prepare('SELECT * FROM tickets WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Ticket not found' });
  const updates = [];
  const params = [];
  if (status !== undefined) {
    if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
    updates.push('status = ?');
    params.push(status);
    updates.push(status === 'closed' ? `closed_at = datetime('now')` : 'closed_at = NULL');
  }
  if (priority !== undefined) {
    if (!PRIORITIES.includes(priority)) return res.status(400).json({ error: 'Invalid priority' });
    updates.push('priority = ?');
    params.push(priority);
  }
  if (assigneeId !== undefined) {
    try {
      updates.push('assignee_id = ?');
      params.push(assertAssignee(db, assigneeId || null));
    } catch (err) {
      return res.status(err.status || 400).json({ error: err.message });
    }
  }
  if (groupId !== undefined) {
    try {
      updates.push('group_id = ?');
      params.push(assertGroup(db, groupId || null));
    } catch (err) {
      return res.status(err.status || 400).json({ error: err.message });
    }
  }
  if (title !== undefined) {
    const nextTitle = String(title).trim();
    if (!nextTitle) return res.status(400).json({ error: 'Title required' });
    if (nextTitle.length > 200) return res.status(400).json({ error: 'Title is too long' });
    updates.push('title = ?');
    params.push(nextTitle);
  }
  if (description !== undefined) {
    if (String(description).length > 10000) return res.status(400).json({ error: 'Description is too long' });
    updates.push('description = ?');
    params.push(description);
  }
  if (updates.length) {
    updates.push(`updated_at = datetime('now')`);
    params.push(req.params.id);
    db.prepare(`UPDATE tickets SET ${updates.join(', ')} WHERE id = ?`).run(...params);
  }
  res.json({ ticket: db.prepare(`${ticketSelect} WHERE t.id = ?`).get(req.params.id) });
});

router.post('/:id/comments', authMiddleware, requireActive, (req, res) => {
  const content = String(req.body.content || '').trim();
  if (!content) return res.status(400).json({ error: 'Comment required' });
  if (content.length > 5000) return res.status(400).json({ error: 'Comment is too long' });
  const scope = ticketVisibility(req.user);
  const ticket = req.db.prepare(`SELECT id FROM tickets t WHERE t.id = ? AND ${scope.clause}`).get(req.params.id, ...scope.params);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  const id = randomUUID();
  req.db.prepare('INSERT INTO comments (id, ticket_id, user_id, content) VALUES (?, ?, ?, ?)')
    .run(id, req.params.id, req.userId, content);
  req.db.prepare(`UPDATE tickets SET updated_at = datetime('now') WHERE id = ?`).run(req.params.id);
  const comment = req.db.prepare(
    'SELECT c.*, u.display_name as user_name FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?'
  ).get(id);
  res.status(201).json({ comment });
});

export default router;
