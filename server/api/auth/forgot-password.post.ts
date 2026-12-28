import { eq } from 'drizzle-orm'
import { getRequestIP } from 'h3'
import { z } from 'zod'
import type { ForgotPasswordResponse } from '#shared/types/auth'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import { users } from '../../database/schema'
import { sendPasswordResetEmail } from '../../utils/mail'
import {
  buildPasswordResetUrl,
  createPasswordResetToken,
} from '../../utils/password-reset'
import { rateLimit } from '../../utils/rate-limit'
import { readBodyOrThrow } from '../../utils/validation'

const forgotPasswordSchema = z.object({
  email: z
    .string({ error: 'กรุณากรอกอีเมล' })
    .trim()
    .min(1, 'กรุณากรอกอีเมล')
    .max(254, 'อีเมลยาวเกินไป')
    .refine((value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), 'รูปแบบอีเมลไม่ถูกต้อง')
    .transform((value) => value.toLowerCase()),
})

export default defineEventHandler(async (event): Promise<ForgotPasswordResponse> => {
  await ensureDemoData()

  const body = await readBodyOrThrow(event, forgotPasswordSchema)
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'local'

  rateLimit(`forgot-password:ip:${ip}`, { limit: 20, windowMs: 15 * 60_000 })
  rateLimit(`forgot-password:email:${ip}:${body.email}`, { limit: 5, windowMs: 15 * 60_000 })

  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
    })
    .from(users)
    .where(eq(users.email, body.email))
    .limit(1)

  const config = useRuntimeConfig(event)
  const exposeResetLink = String(config.exposeResetLink ?? '') === 'true'

  // Always return the same success shape to avoid revealing which emails are registered.
  if (!user) {
    return { sent: true }
  }

  const token = await createPasswordResetToken(user.id)
  const resetUrl = buildPasswordResetUrl(event, token)

  await sendPasswordResetEmail(event, {
    to: user.email,
    displayName: user.displayName,
    resetUrl,
  })

  return exposeResetLink ? { sent: true, devResetUrl: resetUrl } : { sent: true }
})
