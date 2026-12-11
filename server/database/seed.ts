import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { db } from './client'
import { users } from './schema'
import { hashPassword } from '../utils/password'

interface DemoAccount {
  email: string
  username: string
  password: string
  role: 'creator' | 'client'
  displayName: string
  bio: string
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: 'demo@pfoboard.th',
    username: 'demo_creator',
    password: 'demo1234',
    role: 'creator',
    displayName: 'พิมพ์ชนก สตูดิโอ',
    bio: 'ออกแบบแบรนด์และบรรจุภัณฑ์สำหรับสินค้ารักษ์โลก',
  },
  {
    email: 'client@pfoboard.th',
    username: 'demo_client',
    password: 'client1234',
    role: 'client',
    displayName: 'คุณลูกค้าใจดี',
    bio: 'กำลังมองหาครีเอเตอร์สำหรับแบรนด์กาแฟ specialty',
  },
]

/**
 * Insert the demo accounts that do not exist yet. Safe to call on every boot.
 * Auto-seeding is dev-only; run `npm run db:seed` to seed manually in prod.
 */
export async function seedDemoUsers(): Promise<string[]> {
  const created: string[] = []

  for (const account of DEMO_ACCOUNTS) {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, account.email))
      .limit(1)

    if (existing.length > 0) continue

    await db
      .insert(users)
      .values({
        id: randomUUID(),
        email: account.email,
        username: account.username,
        passwordHash: await hashPassword(account.password),
        role: account.role,
        displayName: account.displayName,
        bio: account.bio,
      })
      .onConflictDoNothing()

    created.push(account.email)
  }

  return created
}
