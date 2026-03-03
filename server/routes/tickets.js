import { Router } from 'express';
import { randomUUID } from 'crypto';
import { authMiddleware, requireApproved } from '../middleware/auth.js';

const router = Router();

router.get('/', authMiddleware, requireApproved, (req, res) => {
  const db = req.db;
  const { status, q, limit = 100 } = req.query;
  let sql = `
    SELECT t.*, u.display_name as creator_name, a.display_name as assignee_name, g.name as group_name
    FROM tickets t
    LEFT JOIN users u ON u.id = t.creator_id
    LEFT JOIN users a ON a.id = t.assignee_id
    LEFT JOIN groups g ON g.id = t.group_id
    WHERE 1=1
  `;
  const params = [];
  if (status) {
    sql += ' AND t.status = ?';
    params.push(status);
  }
  if (q) {
    sql += ' AND (t.title LIKE ? OR t.description LIKE ?)';
    const like = `%${q}%`;
    params.push(like, like);
  }
  sql += ' ORDER BY t.created_at DESC LIMIT ?';
  params.push(parseInt(limit, 10) || 100);
  const tickets = db.prepare(sql).all(...params);
  res.json({ tickets });
});

router.get('/search', authMiddleware, requireApproved, (req, res) => {
  const db = req.db;
  const { q } = req.query;
  if (!q || q.length < 2) {
    return res.json({ tickets: [], comments: [] });
  }
  const like = `%${q}%`;
  const tickets = db.prepare(`
    SELECT t.*, u.display_name as creator_name FROM tickets t
    LEFT JOIN users u ON u.id = t.creator_id
    WHERE t.title LIKE ? OR t.description LIKE ?
    ORDER BY t.created_at DESC LIMIT 50
  `).all(like, like);
  const commentRows = db.prepare(`
    SELECT c.*, u.display_name as user_name, t.title as ticket_title, t.id as ticket_id
    FROM comments c
    JOIN users u ON u.id = c.user_id
    JOIN tickets t ON t.id = c.ticket_id
    WHERE c.content LIKE ?
    ORDER BY c.created_at DESC LIMIT 50
  `).all(like);
  res.json({ tickets, comments: commentRows });
});

router.get('/:id', authMiddleware, requireApproved, (req, res) => {
  const db = req.db;
  const ticket = db.prepare(`
    SELECT t.*, u.display_name as creator_name, a.display_name as assignee_name, g.name as group_name
    FROM tickets t
    LEFT JOIN users u ON u.id = t.creator_id
    LEFT JOIN users a ON a.id = t.assignee_id
    LEFT JOIN groups g ON g.id = t.group_id
    WHERE t.id = ?
  `).get(req.params.id);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  const comments = db.prepare(`
    SELECT c.*, u.display_name as user_name FROM comments c
    JOIN users u ON u.id = c.user_id WHERE c.ticket_id = ? ORDER BY c.created_at ASC
  `).all(req.params.id);
  res.json({ ticket, comments });
});

router.post('/', authMiddleware, requireApproved, (req, res) => {
  const db = req.db;
  const { title, description, groupId, assigneeId } = req.body;
  if (!title) return res.status(400).json({ error: 'title required' });
  const id = randomUUID();
  db.prepare(`
    INSERT INTO tickets (id, title, description, creator_id, assignee_id, group_id, status)
    VALUES (?, ?, ?, ?, ?, ?, 'open')
  `).run(id, title, description || '', req.userId, assigneeId || null, groupId || null);
  const ticket = db.prepare(`
    SELECT t.*, u.display_name as creator_name FROM tickets t
    LEFT JOIN users u ON u.id = t.creator_id WHERE t.id = ?
  `).get(id);
  res.status(201).json({ ticket });
});

router.patch('/:id', authMiddleware, requireApproved, (req, res) => {
  const db = req.db;
  const { status, assigneeId, title, description } = req.body;
  const t = db.prepare('SELECT * FROM tickets WHERE id = ?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Ticket not found' });
  const updates = [];
  const params = [];
  if (status !== undefined) {
    updates.push('status = ?');
    params.push(status);
    if (status === 'closed') {
      updates.push('closed_at = datetime("now")');
    }
  }
  if (assigneeId !== undefined) {
    updates.push('assignee_id = ?');
    params.push(assigneeId || null);
  }
  if (title !== undefined) {
    updates.push('title = ?');
    params.push(title);
  }
  if (description !== undefined) {
    updates.push('description = ?');
    params.push(description);
  }
  if (updates.length) {
    params.push(req.params.id);
    db.prepare(`UPDATE tickets SET ${updates.join(', ')} WHERE id = ?`).run(...params);
  }
  const ticket = db.prepare(`
    SELECT t.*, u.display_name as creator_name, a.display_name as assignee_name FROM tickets t
    LEFT JOIN users u ON u.id = t.creator_id LEFT JOIN users a ON a.id = t.assignee_id WHERE t.id = ?
  `).get(req.params.id);
  res.json({ ticket });
});

router.post('/:id/comments', authMiddleware, requireApproved, (req, res) => {
  const db = req.db;
  const { content } = req.body;
  if (!content) return res.status(400).json({ error: 'content required' });
  const t = db.prepare('SELECT * FROM tickets WHERE id = ?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Ticket not found' });
  const id = randomUUID();
  db.prepare('INSERT INTO comments (id, ticket_id, user_id, content) VALUES (?, ?, ?, ?)').run(id, req.params.id, req.userId, content);
  const comment = db.prepare('SELECT c.*, u.display_name as user_name FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?').get(id);
  res.status(201).json({ comment });
});

export default router;
