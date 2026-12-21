import { and, eq, gt } from 'drizzle-orm'
import { createError, getRequestIP } from 'h3'
import { z } from 'zod'
import type { VerifyEmailResponse } from '#shared/types/auth'
import { db } from '../../database/client'
import { emailVerificationTokens, users } from '../../database/schema'
import {
  deleteEmailVerificationTokens,
  hashVerificationToken,
} from '../../utils/email-verification'
import { rateLimit } from '../../utils/rate-limit'
import { readBodyOrThrow } from '../../utils/validation'

const verifyEmailSchema = z.object({
  token: z
    .string({ error: 'ลิงก์ยืนยันอีเมลไม่ถูกต้องหรือหมดอายุ' })
    .trim()
    .min(20, 'ลิงก์ยืนยันอีเมลไม่ถูกต้องหรือหมดอายุ'),
})

export default defineEventHandler(async (event): Promise<VerifyEmailResponse> => {
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'local'
  rateLimit(`verify-email:ip:${ip}`, { limit: 30, windowMs: 15 * 60_000 })

  const body = await readBodyOrThrow(event, verifyEmailSchema)

  const [record] = await db
    .select({
      userId: emailVerificationTokens.userId,
      email: users.email,
    })
    .from(emailVerificationTokens)
    .innerJoin(users, eq(users.id, emailVerificationTokens.userId))
    .where(
      and(
        eq(emailVerificationTokens.id, hashVerificationToken(body.token)),
        gt(emailVerificationTokens.expiresAt, new Date()),
      ),
    )
    .limit(1)

  if (!record) {
    throw createError({
      statusCode: 400,
      statusMessage: 'ลิงก์ยืนยันอีเมลไม่ถูกต้องหรือหมดอายุ กรุณาขอลิงก์ใหม่อีกครั้ง',
    })
  }

  await db
    .update(users)
    .set({ emailVerifiedAt: new Date() })
    .where(eq(users.id, record.userId))
  await deleteEmailVerificationTokens(record.userId)

  return { verified: true, email: record.email }
})
