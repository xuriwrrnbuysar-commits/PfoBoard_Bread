import { randomUUID } from 'node:crypto'
import { eq, or } from 'drizzle-orm'
import { getRequestIP, setResponseStatus } from 'h3'
import type { RegisterResponse } from '#shared/types/auth'
import { db } from '../../database/client'
import { users } from '../../database/schema'
import {
  buildEmailVerificationUrl,
  createEmailVerificationToken,
} from '../../utils/email-verification'
import { sendEmailVerificationEmail } from '../../utils/mail'
import { hashPassword } from '../../utils/password'
import { rateLimit } from '../../utils/rate-limit'
import { createUserSession, toPublicUser } from '../../utils/session'
import { readBodyOrThrow, registerSchema } from '../../utils/validation'

function isUniqueConstraintError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : ''
  return code.startsWith('SQLITE_CONSTRAINT')
}

export default defineEventHandler(async (event): Promise<RegisterResponse> => {
  const body = await readBodyOrThrow(event, registerSchema)
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'local'

  rateLimit(`register:ip:${ip}`, { limit: 8, windowMs: 15 * 60_000 })

  const [existing] = await db
    .select({ email: users.email, username: users.username })
    .from(users)
    .where(or(eq(users.email, body.email), eq(users.username, body.username)))
    .limit(1)

  if (existing) {
    throw createError({
      statusCode: 409,
      statusMessage:
        existing.email === body.email
          ? 'อีเมลนี้ถูกใช้งานแล้ว ลองเข้าสู่ระบบแทน'
          : 'ชื่อผู้ใช้นี้ถูกใช้งานแล้ว กรุณาเลือกชื่ออื่น',
    })
  }

  const passwordHash = await hashPassword(body.password)

  let inserted
  try {
    inserted = await db
      .insert(users)
      .values({
        id: randomUUID(),
        username: body.username,
        email: body.email,
        passwordHash,
        role: body.role,
        displayName: body.username,
      })
      .returning()
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw createError({
        statusCode: 409,
        statusMessage: 'อีเมลหรือชื่อผู้ใช้นี้อาจถูกใช้งานแล้ว กรุณาลองใหม่อีกครั้ง',
      })
    }
    throw error
  }

  const user = inserted[0]
  if (!user) {
    throw createError({ statusCode: 500, statusMessage: 'สร้างบัญชีไม่สำเร็จ กรุณาลองใหม่' })
  }

  const verifyToken = await createEmailVerificationToken(user.id)
  const verifyUrl = buildEmailVerificationUrl(event, verifyToken)
  const verificationSent = await sendEmailVerificationEmail(event, {
    to: user.email,
    displayName: user.displayName,
    verifyUrl,
  })

  await createUserSession(event, user.id, false)
  setResponseStatus(event, 201)

  const exposeVerifyLink = String(useRuntimeConfig(event).exposeVerifyLink ?? '') === 'true'

  return {
    user: toPublicUser(user),
    verificationSent,
    ...(exposeVerifyLink ? { devVerifyUrl: verifyUrl } : {}),
  }
})
