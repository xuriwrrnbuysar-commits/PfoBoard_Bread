import { eq, or } from 'drizzle-orm'
import { getRequestIP, setResponseStatus } from 'h3'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import { users } from '../../database/schema'
import { verifyPassword } from '../../utils/password'
import { rateLimit, resetRateLimit } from '../../utils/rate-limit'
import { createUserSession, toPublicUser } from '../../utils/session'
import { loginSchema, readBodyOrThrow } from '../../utils/validation'

/**
 * A real scrypt hash used only when the account does not exist, so unknown
 * identifiers take the same time as wrong passwords (basic user enumeration
 * protection). The password behind it is a random throwaway value.
 */
const TIMING_GUARD_HASH =
  'scrypt$16384$8$1$j_dcCpit7_YchfR7uMRhnw$mse9Bs2klMkZ6wAgzlQ9I0jrpMikSqn8mnSgwnaI9Mi_Y1w7lBjLJOosO4q2Nnj5W7J5xpDozj9sVHgdrL_2dg'

export default defineEventHandler(async (event) => {
  await ensureDemoData()

  const body = await readBodyOrThrow(event, loginSchema)
  const identifier = body.identifier.toLowerCase()
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'local'

  // Two windows: a broad per-IP cap plus a tighter per-account cap.
  rateLimit(`login:ip:${ip}`, { limit: 30, windowMs: 10 * 60_000 })
  const accountKey = `login:account:${ip}:${identifier}`
  rateLimit(accountKey, { limit: 10, windowMs: 10 * 60_000 })

  const [user] = await db
    .select()
    .from(users)
    .where(or(eq(users.email, identifier), eq(users.username, identifier)))
    .limit(1)

  // Always run a scrypt verification, even for unknown accounts.
  const passwordMatches = await verifyPassword(
    body.password,
    user?.passwordHash ?? TIMING_GUARD_HASH,
  )

  if (!user || !passwordMatches) {
    throw createError({
      statusCode: 401,
      statusMessage: 'อีเมล/ชื่อผู้ใช้ หรือรหัสผ่านไม่ถูกต้อง',
    })
  }

  resetRateLimit(accountKey)
  await createUserSession(event, user.id, body.remember)
  setResponseStatus(event, 200)

  return { user: toPublicUser(user) }
})
