import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import path from 'path';
import { mkdirSync } from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
const dbPath = process.env.HELPDESK_DB || path.join(dataDir, 'helpdesk.db');
mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 3000');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    display_name TEXT,
    azure_id TEXT,
    role TEXT DEFAULT 'user',
    approved INTEGER DEFAULT 0,
    password_hash TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS groups (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    can_approve_users INTEGER DEFAULT 0,
    description TEXT
  );

  CREATE TABLE IF NOT EXISTS user_groups (
    user_id TEXT NOT NULL,
    group_id TEXT NOT NULL,
    PRIMARY KEY (user_id, group_id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (group_id) REFERENCES groups(id)
  );

  CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'open',
    priority TEXT DEFAULT 'normal',
    creator_id TEXT NOT NULL,
    assignee_id TEXT,
    group_id TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    closed_at TEXT,
    FOREIGN KEY (creator_id) REFERENCES users(id),
    FOREIGN KEY (assignee_id) REFERENCES users(id),
    FOREIGN KEY (group_id) REFERENCES groups(id)
  );

  CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    ticket_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (ticket_id) REFERENCES tickets(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE INDEX IF NOT EXISTS idx_tickets_creator ON tickets(creator_id);
  CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
  CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority);
  CREATE INDEX IF NOT EXISTS idx_tickets_created ON tickets(created_at);
  CREATE INDEX IF NOT EXISTS idx_comments_ticket ON comments(ticket_id);
  CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  CREATE INDEX IF NOT EXISTS idx_users_approved ON users(approved);
  CREATE INDEX IF NOT EXISTS idx_users_azure ON users(azure_id);
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`);

function addColumn(table, column, ddl) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!cols.some((col) => col.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
  }
}

addColumn('tickets', 'priority', "TEXT DEFAULT 'normal'");
addColumn('tickets', 'updated_at', 'TEXT');
db.prepare(`UPDATE tickets SET priority = 'normal' WHERE priority IS NULL OR priority = ''`).run();
db.prepare(`UPDATE tickets SET updated_at = created_at WHERE updated_at IS NULL`).run();

const groupCount = db.prepare('SELECT COUNT(*) as c FROM groups').get();
if (groupCount && groupCount.c === 0) {
  db.exec(`
    INSERT INTO groups (id, name, can_approve_users, description) VALUES
    ('admins', 'Admins', 1, 'Can approve users and reset passwords'),
    ('frontend', 'Frontend', 0, 'Frontend team'),
    ('backend', 'Backend', 0, 'Backend team');
  `);
}

db.exec(`CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);`);

db.prepare(`
  UPDATE users
  SET role = 'admin'
  WHERE id IN (
    SELECT ug.user_id FROM user_groups ug
    JOIN groups g ON g.id = ug.group_id
    WHERE g.can_approve_users = 1
  )
  AND IFNULL(role, '') NOT IN ('technician', 'reporter')
`).run();

const prepared = new Map();

export function stmt(sql) {
  let statement = prepared.get(sql);
  if (!statement) {
    statement = db.prepare(sql);
    prepared.set(sql, statement);
  }
  return statement;
}

export default db;
