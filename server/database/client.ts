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
  email_verified_at INTEGER,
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

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS password_reset_tokens_user_id_idx ON password_reset_tokens (user_id);
CREATE INDEX IF NOT EXISTS password_reset_tokens_expires_at_idx ON password_reset_tokens (expires_at);

CREATE TABLE IF NOT EXISTS email_verification_tokens (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS email_verification_tokens_user_id_idx ON email_verification_tokens (user_id);
CREATE INDEX IF NOT EXISTS email_verification_tokens_expires_at_idx ON email_verification_tokens (expires_at);

CREATE TABLE IF NOT EXISTS creator_profiles (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  specialties TEXT NOT NULL,
  rating REAL NOT NULL DEFAULT 0,
  completed_jobs INTEGER NOT NULL DEFAULT 0,
  response_time TEXT NOT NULL DEFAULT 'ตอบกลับใน 1 ชม.',
  starting_price INTEGER NOT NULL DEFAULT 0,
  available INTEGER NOT NULL DEFAULT 1,
  cover_image TEXT
);

CREATE TABLE IF NOT EXISTS portfolios (
  id TEXT PRIMARY KEY NOT NULL,
  creator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  tags TEXT NOT NULL,
  description TEXT NOT NULL,
  cover_image TEXT NOT NULL,
  images TEXT NOT NULL DEFAULT '[]',
  tools TEXT NOT NULL DEFAULT '[]',
  process_steps TEXT NOT NULL DEFAULT '[]',
  starting_price INTEGER NOT NULL DEFAULT 0,
  likes INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'available',
  published_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS portfolios_creator_id_idx ON portfolios (creator_id);
CREATE INDEX IF NOT EXISTS portfolios_category_idx ON portfolios (category);
CREATE INDEX IF NOT EXISTS portfolios_status_idx ON portfolios (status);
CREATE INDEX IF NOT EXISTS portfolios_published_at_idx ON portfolios (published_at);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY NOT NULL,
  creator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  portfolio_id TEXT REFERENCES portfolios(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  cover_image TEXT NOT NULL,
  images TEXT NOT NULL DEFAULT '[]',
  rating REAL NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'available',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS services_creator_id_idx ON services (creator_id);
CREATE INDEX IF NOT EXISTS services_portfolio_id_idx ON services (portfolio_id);
CREATE INDEX IF NOT EXISTS services_category_idx ON services (category);

CREATE TABLE IF NOT EXISTS service_packages (
  id TEXT PRIMARY KEY NOT NULL,
  service_id TEXT NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL,
  deliverables TEXT NOT NULL DEFAULT '[]',
  revisions INTEGER NOT NULL DEFAULT 1,
  delivery_days INTEGER NOT NULL DEFAULT 7,
  recommended INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS service_packages_service_id_idx ON service_packages (service_id);

CREATE TABLE IF NOT EXISTS service_reviews (
  id TEXT PRIMARY KEY NOT NULL,
  service_id TEXT NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  author TEXT NOT NULL,
  project TEXT NOT NULL,
  rating REAL NOT NULL DEFAULT 5,
  text TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS service_reviews_service_id_idx ON service_reviews (service_id);

CREATE TABLE IF NOT EXISTS job_requests (
  id TEXT PRIMARY KEY NOT NULL,
  code TEXT NOT NULL,
  creator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  client_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  service_id TEXT REFERENCES services(id) ON DELETE SET NULL,
  package_id TEXT REFERENCES service_packages(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  client_project TEXT NOT NULL,
  title TEXT NOT NULL,
  brief TEXT NOT NULL DEFAULT '',
  usage_note TEXT NOT NULL DEFAULT '',
  budget INTEGER NOT NULL DEFAULT 0,
  duration_days INTEGER NOT NULL DEFAULT 7,
  status TEXT NOT NULL DEFAULT 'new',
  stage INTEGER NOT NULL DEFAULT 0,
  total_stages INTEGER NOT NULL DEFAULT 3,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS job_requests_creator_id_idx ON job_requests (creator_id);
CREATE INDEX IF NOT EXISTS job_requests_status_idx ON job_requests (status);

CREATE TABLE IF NOT EXISTS user_settings (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  notify_messages INTEGER NOT NULL DEFAULT 1,
  notify_updates INTEGER NOT NULL DEFAULT 1,
  notify_news INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS payout_accounts (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  account_name TEXT NOT NULL,
  updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'system',
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  link TEXT NOT NULL DEFAULT '',
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS notifications_user_id_idx ON notifications (user_id);
CREATE INDEX IF NOT EXISTS notifications_is_read_idx ON notifications (is_read);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY NOT NULL,
  code TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_id TEXT REFERENCES job_requests(id) ON DELETE SET NULL,
  order_code TEXT NOT NULL DEFAULT '',
  label TEXT NOT NULL,
  amount INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'success',
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS transactions_user_id_idx ON transactions (user_id);

CREATE TABLE IF NOT EXISTS collections (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS collections_user_id_idx ON collections (user_id);

CREATE TABLE IF NOT EXISTS collection_items (
  id TEXT PRIMARY KEY NOT NULL,
  collection_id TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  portfolio_id TEXT NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  added_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS collection_items_collection_id_idx ON collection_items (collection_id);
CREATE INDEX IF NOT EXISTS collection_items_portfolio_id_idx ON collection_items (portfolio_id);
CREATE UNIQUE INDEX IF NOT EXISTS collection_items_unique_idx ON collection_items (collection_id, portfolio_id);

CREATE TABLE IF NOT EXISTS order_reviews (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT NOT NULL UNIQUE REFERENCES job_requests(id) ON DELETE CASCADE,
  creator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating REAL NOT NULL DEFAULT 5,
  quality INTEGER NOT NULL DEFAULT 5,
  communication INTEGER NOT NULL DEFAULT 5,
  punctuality INTEGER NOT NULL DEFAULT 5,
  tags TEXT NOT NULL DEFAULT '[]',
  comment TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS order_reviews_creator_id_idx ON order_reviews (creator_id);

CREATE TABLE IF NOT EXISTS order_stage_files (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT NOT NULL REFERENCES job_requests(id) ON DELETE CASCADE,
  stage INTEGER NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  data_url TEXT NOT NULL,
  uploaded_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS order_stage_files_order_id_idx ON order_stage_files (order_id);

CREATE TABLE IF NOT EXISTS order_stage_comments (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT NOT NULL REFERENCES job_requests(id) ON DELETE CASCADE,
  stage INTEGER NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS order_stage_comments_order_id_idx ON order_stage_comments (order_id);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT NOT NULL REFERENCES job_requests(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL DEFAULT '',
  file_name TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL DEFAULT '',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  data_url TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS messages_order_id_idx ON messages (order_id);
CREATE INDEX IF NOT EXISTS messages_created_at_idx ON messages (created_at);

CREATE TABLE IF NOT EXISTS conversation_reads (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT NOT NULL REFERENCES job_requests(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  last_read_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE UNIQUE INDEX IF NOT EXISTS conversation_reads_unique_idx ON conversation_reads (order_id, user_id);

CREATE TABLE IF NOT EXISTS escrow_payments (
  id TEXT PRIMARY KEY NOT NULL,
  code TEXT NOT NULL,
  order_id TEXT NOT NULL REFERENCES job_requests(id) ON DELETE CASCADE,
  stage INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  fee INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,
  method TEXT NOT NULL DEFAULT 'promptpay',
  status TEXT NOT NULL DEFAULT 'pending',
  paid_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE UNIQUE INDEX IF NOT EXISTS escrow_payments_code_unique ON escrow_payments (code);
CREATE UNIQUE INDEX IF NOT EXISTS escrow_payments_order_stage_unique ON escrow_payments (order_id, stage);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY NOT NULL,
  reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL,
  target_ref TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS reports_reporter_id_idx ON reports (reporter_id);
CREATE INDEX IF NOT EXISTS reports_status_idx ON reports (status);

CREATE TABLE IF NOT EXISTS user_blocks (
  id TEXT PRIMARY KEY NOT NULL,
  blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE UNIQUE INDEX IF NOT EXISTS user_blocks_unique_idx ON user_blocks (blocker_id, blocked_user_id);
CREATE INDEX IF NOT EXISTS user_blocks_blocker_id_idx ON user_blocks (blocker_id);

CREATE TABLE IF NOT EXISTS follows (
  id TEXT PRIMARY KEY NOT NULL,
  follower_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE UNIQUE INDEX IF NOT EXISTS follows_pair_unique ON follows (follower_id, following_id);
CREATE INDEX IF NOT EXISTS follows_following_id_idx ON follows (following_id);

CREATE TABLE IF NOT EXISTS uploads (
  id TEXT PRIMARY KEY NOT NULL,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  data TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS uploads_owner_id_idx ON uploads (owner_id);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS tags (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE UNIQUE INDEX IF NOT EXISTS tags_name_unique ON tags (name);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY NOT NULL,
  admin_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  admin_name TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx ON audit_logs (created_at);

CREATE TABLE IF NOT EXISTS site_banners (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  link_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS featured_items (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL,
  ref_id TEXT NOT NULL,
  label TEXT NOT NULL DEFAULT '',
  pinned INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
`

export { getDatabasePath }

/**
 * เพิ่มคอลัมน์ใหม่ให้ฐานข้อมูลเดิมโดยไม่ทำให้ข้อมูลหาย
 * คืนค่า true เมื่อเพิ่มคอลัมน์จริง (ใช้ตัดสินใจว่าต้อง backfill ข้อมูลเดิมหรือไม่)
 */
function ensureColumn(
  sqlite: InstanceType<typeof Database>,
  table: string,
  column: string,
  definition: string,
): boolean {
  const columns = sqlite.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>
  if (columns.some((item) => item.name === column)) return false
  sqlite.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
  return true
}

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
  // บัญชีเดิมทั้งหมดถือว่ายืนยันอีเมลแล้ว เพื่อไม่ให้ผู้ใช้เดิมถูกล็อกหรือเห็นแจ้งเตือนยืนยันอีเมล
  if (ensureColumn(sqlite, 'users', 'email_verified_at', 'INTEGER')) {
    sqlite.exec('UPDATE users SET email_verified_at = created_at WHERE email_verified_at IS NULL')
  }
  ensureColumn(sqlite, 'job_requests', 'client_id', 'TEXT REFERENCES users(id) ON DELETE SET NULL')
  ensureColumn(sqlite, 'job_requests', 'service_id', 'TEXT REFERENCES services(id) ON DELETE SET NULL')
  ensureColumn(sqlite, 'job_requests', 'package_id', 'TEXT REFERENCES service_packages(id) ON DELETE SET NULL')
  ensureColumn(sqlite, 'job_requests', 'brief', "TEXT NOT NULL DEFAULT ''")
  ensureColumn(sqlite, 'job_requests', 'usage_note', "TEXT NOT NULL DEFAULT ''")
  sqlite.exec(
    'CREATE INDEX IF NOT EXISTS job_requests_client_id_idx ON job_requests (client_id);',
  )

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
