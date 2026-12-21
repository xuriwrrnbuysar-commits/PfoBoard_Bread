import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^#shared\/(.*)$/,
        replacement: resolve(process.cwd(), 'shared/$1'),
      },
    ],
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    env: {
      // ให้โมดูลที่ import database client ระหว่างทดสอบใช้ไฟล์ชั่วคราว ไม่แตะฐานข้อมูลจริง
      NUXT_DATABASE_PATH: join(tmpdir(), `pfoboard-vitest-${process.pid}.db`),
    },
  },
})
