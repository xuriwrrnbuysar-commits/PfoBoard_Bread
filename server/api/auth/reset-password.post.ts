import { and, eq, gt } from 'drizzle-orm'
import { createError, getRequestIP } from 'h3'
import { z } from 'zod'
import type { ResetPasswordResponse } from '#shared/types/auth'
import { db } from '../../database/client'
import { passwordResetTokens, sessions, users } from '../../database/schema'
import { hashPassword, verifyPassword } from '../../utils/password'
import { hashResetToken } from '../../utils/password-reset'
import { rateLimit } from '../../utils/rate-limit'
import { readBodyOrThrow } from '../../utils/validation'

const resetPasswordSchema = z
  .object({
    token: z
      .string({ error: 'ลิงก์รีเซ็ตรหัสผ่านไม่ถูกต้องหรือหมดอายุ' })
      .trim()
      .min(20, 'ลิงก์รีเซ็ตรหัสผ่านไม่ถูกต้องหรือหมดอายุ'),
    password: z
      .string({ error: 'กรุณากรอกรหัสผ่านใหม่' })
      .min(8, 'รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร')
      .max(128, 'รหัสผ่านใหม่ยาวเกินไป'),
    confirmPassword: z
      .string({ error: 'กรุณายืนยันรหัสผ่านใหม่' })
      .min(1, 'กรุณายืนยันรหัสผ่านใหม่'),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: 'รหัสผ่านยืนยันไม่ตรงกัน',
    path: ['confirmPassword'],
  })

export default defineEventHandler(async (event): Promise<ResetPasswordResponse> => {
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'local'
  rateLimit(`reset-password:ip:${ip}`, { limit: 20, windowMs: 15 * 60_000 })

  const body = await readBodyOrThrow(event, resetPasswordSchema)

  const [record] = await db
    .select({
      user: users,
    })
    .from(passwordResetTokens)
    .innerJoin(users, eq(users.id, passwordResetTokens.userId))
    .where(
      and(
        eq(passwordResetTokens.id, hashResetToken(body.token)),
        gt(passwordResetTokens.expiresAt, new Date()),
      ),
    )
    .limit(1)

  if (!record) {
    throw createError({
      statusCode: 400,
      statusMessage: 'ลิงก์รีเซ็ตรหัสผ่านไม่ถูกต้องหรือหมดอายุ กรุณาขอลิงก์ใหม่อีกครั้ง',
    })
  }

  if (await verifyPassword(body.password, record.user.passwordHash)) {
    throw createError({
      statusCode: 422,
      statusMessage: 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม',
    })
  }

  const passwordHash = await hashPassword(body.password)

  await db.update(users).set({ passwordHash }).where(eq(users.id, record.user.id))
  await db.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, record.user.id))
  // Revoke every existing session so a leaked or stale login cannot stay signed in.
  await db.delete(sessions).where(eq(sessions.userId, record.user.id))

  return { reset: true }
})
