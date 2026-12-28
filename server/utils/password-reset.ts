import { createHash, randomBytes } from 'node:crypto'
import type { H3Event } from 'h3'
import { getRequestURL } from 'h3'
import { eq, lt } from 'drizzle-orm'
import { db } from '../database/client'
import { passwordResetTokens } from '../database/schema'

export const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000

/** Hash a reset token before storing it. Raw tokens only ever exist in the email link. */
export function hashResetToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/** Invalidate old tokens for the user and create a fresh one. Returns the raw token. */
export async function createPasswordResetToken(userId: string): Promise<string> {
  const now = new Date()
  const token = randomBytes(32).toString('base64url')

  await db.delete(passwordResetTokens).where(lt(passwordResetTokens.expiresAt, now))
  await db.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, userId))
  await db.insert(passwordResetTokens).values({
    id: hashResetToken(token),
    userId,
    expiresAt: new Date(now.getTime() + PASSWORD_RESET_TTL_MS),
  })

  return token
}

/** Build an absolute reset-password URL from NUXT_SITE_URL or the incoming request origin. */
export function buildPasswordResetUrl(event: H3Event, token: string): string {
  const config = useRuntimeConfig(event)
  const configured = String(config.siteUrl ?? '').trim().replace(/\/+$/, '')
  const origin = configured || getRequestURL(event).origin
  return `${origin}/reset-password?token=${encodeURIComponent(token)}`
}
