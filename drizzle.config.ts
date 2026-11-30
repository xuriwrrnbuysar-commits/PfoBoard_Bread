import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './server/database/schema.ts',
  out: './server/database/migrations',
  dialect: 'sqlite',
  dbCredentials: {
    url: process.env.NUXT_DATABASE_PATH || './data/pfoboard.db',
  },
  verbose: true,
  strict: true,
})
