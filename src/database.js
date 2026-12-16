import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('data/telegeram.sqlite');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    telegram_id INTEGER PRIMARY KEY,
    username TEXT,
    first_name TEXT NOT NULL,
    last_name TEXT,
    telegram_language TEXT,
    preferred_language TEXT NOT NULL DEFAULT 'fa',
    joined_at TEXT NOT NULL,
    last_seen_at TEXT NOT NULL
  );
`);

const saveUserStatement = db.prepare(`
  INSERT INTO users (
    telegram_id, username, first_name, last_name,
    telegram_language, joined_at, last_seen_at
  )
  VALUES (?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(telegram_id) DO UPDATE SET
    username = excluded.username,
    first_name = excluded.first_name,
    last_name = excluded.last_name,
    telegram_language = excluded.telegram_language,
    last_seen_at = excluded.last_seen_at
`);

export function saveUser(user) {
  const now = new Date().toISOString();

  saveUserStatement.run(
    user.id,
    user.username ?? null,
    user.first_name ?? 'کاربر',
    user.last_name ?? null,
    user.language_code ?? null,
    now,
    now
  );
}

export function getUser(id) {
  return db.prepare(
    'SELECT * FROM users WHERE telegram_id = ?'
  ).get(id);
}

export function getUserCount() {
  return db.prepare(
    'SELECT COUNT(*) AS total FROM users'
  ).get().total;
}

export function getTodayUserCount() {
  return db.prepare(`
    SELECT COUNT(*) AS total
    FROM users
    WHERE date(joined_at) = date('now')
  `).get().total;
}
