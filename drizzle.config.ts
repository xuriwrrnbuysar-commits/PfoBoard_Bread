import { defineConfig } from 'drizzle-kit'
import { getDatabasePath } from './server/database/path'

export default defineConfig({
  schema: './server/database/schema.ts',
  out: './server/database/migrations',
  dialect: 'sqlite',
  dbCredentials: {
    // บน Vercel จะได้ /tmp/data/sqlite.db โดยอัตโนมัติ, local ใช้ ./data/pfoboard.db
    url: getDatabasePath(),
  },
  verbose: true,
  strict: true,
})
