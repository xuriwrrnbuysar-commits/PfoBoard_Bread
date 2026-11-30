import { mkdirSync } from 'node:fs'
import { dirname, isAbsolute, resolve } from 'node:path'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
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
`

export function getDatabasePath(): string {
  const configured = process.env.NUXT_DATABASE_PATH || './data/pfoboard.db'
  return isAbsolute(configured) ? configured : resolve(process.cwd(), configured)
}

function createInstance() {
  const file = getDatabasePath()
  mkdirSync(dirname(file), { recursive: true })

  const sqlite = new Database(file)
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')
  sqlite.pragma('busy_timeout = 5000')
  sqlite.exec(SCHEMA_SQL)

  return { sqlite, db: drizzle(sqlite, { schema }) }
}

// Reuse the connection across Vite/Nitro HMR reloads.
const globalForDb = globalThis as typeof globalThis & {
  __pfoboardDb?: ReturnType<typeof createInstance>
}

const instance = (globalForDb.__pfoboardDb ??= createInstance())

export const sqlite = instance.sqlite
export const db = instance.db
