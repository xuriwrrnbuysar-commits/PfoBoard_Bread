import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { getDatabasePath, isVercel } from './path'
import * as schema from './schema'

/**
 * Idempotent DDL. Keeping the bootstrap here means a fresh clone can run
 * `npm run dev` without a separate migration step. drizzle-kit is still wired
 * up for generating versioned migrations as the schema grows.
 */
const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  username TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'creator',
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  bio TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique ON users (username);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (email);
CREATE INDEX IF NOT EXISTS users_role_idx ON users (role);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  user_agent TEXT,
  ip TEXT
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions (expires_at);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY NOT NULL,
  creator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL,
  rating REAL NOT NULL DEFAULT 5,
  review_count INTEGER NOT NULL DEFAULT 0,
  badge TEXT,
  image_url TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS services_creator_id_idx ON services (creator_id);
CREATE INDEX IF NOT EXISTS services_category_idx ON services (category);
CREATE INDEX IF NOT EXISTS services_is_active_idx ON services (is_active);
`

export { getDatabasePath }

function createInstance() {
  const file = getDatabasePath()
  mkdirSync(dirname(file), { recursive: true })

  const sqlite = new Database(file)
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')
  sqlite.pragma('busy_timeout = 5000')

  // สร้างตาราง/ดัชนีที่ยังไม่มีทุกครั้งที่เชื่อมต่อ
  // (จำเป็นบน Vercel เพราะไฟล์ใน /tmp อาจถูกล้างเมื่อ instance เริ่มใหม่)
  sqlite.exec(SCHEMA_SQL)

  if (isVercel()) {
    console.info(`[pfoboard] Vercel: ใช้ SQLite ชั่วคราวที่ ${file} (ข้อมูลจะหายเมื่อ instance รีเซ็ต)`)
  }

  return { sqlite, db: drizzle(sqlite, { schema }) }
}

// Reuse the connection across Vite/Nitro HMR reloads.
const globalForDb = globalThis as typeof globalThis & {
  __pfoboardDb?: ReturnType<typeof createInstance>
}

const instance = (globalForDb.__pfoboardDb ??= createInstance())

export const sqlite = instance.sqlite
export const db = instance.db
