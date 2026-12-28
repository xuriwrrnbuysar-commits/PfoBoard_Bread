import { and, eq, ne } from 'drizzle-orm'
import { createError } from 'h3'
import { z } from 'zod'
import type { ChangeEmailResponse } from '#shared/types/auth'
import { db } from '../../database/client'
import { users } from '../../database/schema'
import {
  buildEmailVerificationUrl,
  createEmailVerificationToken,
  deleteEmailVerificationTokens,
} from '../../utils/email-verification'
import { sendEmailVerificationEmail } from '../../utils/mail'
import { verifyPassword } from '../../utils/password'
import { rateLimit } from '../../utils/rate-limit'
import { requireUser } from '../../utils/session'
import { readBodyOrThrow } from '../../utils/validation'

const emailSchema = z.object({
  email: z
    .email('รูปแบบอีเมลไม่ถูกต้อง')
    .max(254, 'อีเมลยาวเกินไป')
    .transform((value) => value.toLowerCase()),
  password: z.string({ error: 'กรุณากรอกรหัสผ่านเพื่อยืนยัน' }).min(1, 'กรุณากรอกรหัสผ่านเพื่อยืนยัน'),
})

export default defineEventHandler(async (event): Promise<ChangeEmailResponse> => {
  const user = await requireUser(event)
  const body = await readBodyOrThrow(event, emailSchema)

  rateLimit(`change-email:user:${user.id}`, { limit: 5, windowMs: 15 * 60_000 })

  const valid = await verifyPassword(body.password, user.passwordHash)
  if (!valid) {
    throw createError({ statusCode: 400, statusMessage: 'รหัสผ่านไม่ถูกต้อง' })
  }

  if (body.email === user.email) {
    throw createError({ statusCode: 400, statusMessage: 'อีเมลใหม่ต้องไม่ซ้ำกับอีเมลเดิม' })
  }

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.email, body.email), ne(users.id, user.id)))
    .limit(1)

  if (existing) {
    throw createError({ statusCode: 409, statusMessage: 'อีเมลนี้ถูกใช้งานแล้ว' })
  }

  // Changing email always requires verifying the new address again.
  await db
    .update(users)
    .set({ email: body.email, emailVerifiedAt: null })
    .where(eq(users.id, user.id))
  await deleteEmailVerificationTokens(user.id)

  const verifyToken = await createEmailVerificationToken(user.id)
  const verifyUrl = buildEmailVerificationUrl(event, verifyToken)
  const verificationSent = await sendEmailVerificationEmail(event, {
    to: body.email,
    displayName: user.displayName,
    verifyUrl,
  })

  const exposeVerifyLink = String(useRuntimeConfig(event).exposeVerifyLink ?? '') === 'true'

  return {
    email: body.email,
    emailVerified: false,
    verificationSent,
    ...(exposeVerifyLink ? { devVerifyUrl: verifyUrl } : {}),
  }
})
