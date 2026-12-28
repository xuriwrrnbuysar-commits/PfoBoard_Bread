import { createError, deleteCookie, getCookie, getRequestIP, getRequestURL, setCookie } from 'h3'
import type { H3Event } from 'h3'
import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt, lt } from 'drizzle-orm'
import type { AuthUser } from '#shared/types/auth'
import { db } from '../database/client'
import { sessions, users, type UserRow } from '../database/schema'

export const SESSION_COOKIE = 'pfoboard_session'
const DAY_MS = 24 * 60 * 60 * 1000

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function toPublicUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    role: row.role,
    displayName: row.displayName,
    avatarUrl: row.avatarUrl,
    bio: row.bio,
    emailVerified: Boolean(row.emailVerifiedAt),
    createdAt: row.createdAt.toISOString(),
  }
}

/** Create a server-side session and set the opaque token as an httpOnly cookie. */
export async function createUserSession(
  event: H3Event,
  userId: string,
  remember: boolean,
): Promise<void> {
  const token = randomBytes(32).toString('base64url')
  const ttl = remember ? 30 * DAY_MS : DAY_MS
  const expiresAt = new Date(Date.now() + ttl)

  // Opportunistic cleanup keeps the table from growing forever.
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()))

  await db.insert(sessions).values({
    id: hashToken(token),
    userId,
    expiresAt,
    userAgent: (event.node.req.headers['user-agent'] || '').slice(0, 255) || null,
    ip: getRequestIP(event, { xForwardedFor: true }) || null,
  })

  const secure = getRequestURL(event).protocol === 'https:'
  setCookie(event, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: Math.floor(ttl / 1000),
  })
}

/** Resolve the current user from the session cookie, or null. */
export async function getCurrentUser(event: H3Event): Promise<UserRow | null> {
  const token = getCookie(event, SESSION_COOKIE)
  if (!token) return null

  const rows = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1)

  return rows[0]?.user ?? null
}

/** Throw 401 when there is no valid session. */
export async function requireUser(event: H3Event): Promise<UserRow> {
  const user = await getCurrentUser(event)
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'กรุณาเข้าสู่ระบบก่อนดำเนินการ' })
  }
  return user
}

/** Throw 401 when there is no valid session, or 403 when the user is not an admin. */
export async function requireAdmin(event: H3Event): Promise<UserRow> {
  const user = await requireUser(event)
  if (user.role !== 'admin') {
    throw createError({ statusCode: 403, statusMessage: 'เฉพาะผู้ดูแลระบบเท่านั้นที่เข้าถึงส่วนนี้ได้' })
  }
  return user
}

/** Delete the current session row and clear the cookie. */
export async function destroyUserSession(event: H3Event): Promise<void> {
  const token = getCookie(event, SESSION_COOKIE)
  if (token) {
    await db.delete(sessions).where(eq(sessions.id, hashToken(token)))
  }
  deleteCookie(event, SESSION_COOKIE, { path: '/' })
}
