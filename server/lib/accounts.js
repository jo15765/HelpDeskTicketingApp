import { randomUUID } from 'node:crypto';
import { hashPassword } from './security.js';

export function userCount(db) {
  return db.prepare('SELECT COUNT(*) as c FROM users').get().c;
}

export function createAccount(db, {
  email,
  displayName,
  azureId = null,
  password = null,
  role = null,
  active = false,
}) {
  const id = randomUUID();
  db.prepare(
    `INSERT INTO users (id, email, display_name, azure_id, role, approved, password_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    email,
    displayName || email,
    azureId,
    role,
    active ? 1 : 0,
    password ? hashPassword(password) : null,
  );
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
}
