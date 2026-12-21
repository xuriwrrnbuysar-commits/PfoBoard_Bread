import { createHash, randomBytes } from 'node:crypto'
import type { H3Event } from 'h3'
import { getRequestURL } from 'h3'
import { eq, lt } from 'drizzle-orm'
import { db } from '../database/client'
import { emailVerificationTokens } from '../database/schema'

export const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000

/** Hash a verification token before storing it. Raw tokens only ever exist in the email link. */
export function hashVerificationToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/** Invalidate old tokens for the user and create a fresh one. Returns the raw token. */
export async function createEmailVerificationToken(userId: string): Promise<string> {
  const now = new Date()
  const token = randomBytes(32).toString('base64url')

  await db.delete(emailVerificationTokens).where(lt(emailVerificationTokens.expiresAt, now))
  await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.userId, userId))
  await db.insert(emailVerificationTokens).values({
    id: hashVerificationToken(token),
    userId,
    expiresAt: new Date(now.getTime() + EMAIL_VERIFICATION_TTL_MS),
  })

  return token
}

/** Remove every pending verification token for a user (e.g. after verifying or changing email). */
export async function deleteEmailVerificationTokens(userId: string): Promise<void> {
  await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.userId, userId))
}

/** Build an absolute verification URL from NUXT_SITE_URL or the incoming request origin. */
export function buildEmailVerificationUrl(event: H3Event, token: string): string {
  const config = useRuntimeConfig(event)
  const configured = String(config.siteUrl ?? '').trim().replace(/\/+$/, '')
  const origin = configured || getRequestURL(event).origin
  return `${origin}/verify-email?token=${encodeURIComponent(token)}`
}
