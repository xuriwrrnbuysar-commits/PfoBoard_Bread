import { isAbsolute, resolve } from 'node:path'

/**
 * Vercel / serverless เขียนไฟล์ได้เฉพาะใน /tmp และไฟล์จะหายเมื่อ instance
 * ถูก recycle — ใช้สำหรับเว็บต้นแบบเท่านั้น ไม่ใช่ที่เก็บข้อมูลถาวร
 */
export const VERCEL_DATABASE_PATH = '/tmp/data/sqlite.db'

export function isVercel(): boolean {
  return Boolean(process.env.VERCEL)
}

/**
 * เลือกที่อยู่ไฟล์ SQLite ตามสภาพแวดล้อม:
 * - บน Vercel: ใช้ /tmp/data/sqlite.db (หรือ NUXT_DATABASE_PATH ที่ชี้เข้า /tmp)
 * - local/อื่นๆ: ใช้ NUXT_DATABASE_PATH หรือ ./data/pfoboard.db ตามเดิม
 */
export function getDatabasePath(): string {
  if (isVercel()) {
    const configured = process.env.NUXT_DATABASE_PATH
    if (configured?.startsWith('/tmp/')) return configured
    return VERCEL_DATABASE_PATH
  }

  const configured = process.env.NUXT_DATABASE_PATH || './data/pfoboard.db'
  return isAbsolute(configured) ? configured : resolve(process.cwd(), configured)
}
