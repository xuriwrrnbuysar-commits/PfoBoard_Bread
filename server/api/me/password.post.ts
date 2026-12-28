import { eq } from 'drizzle-orm'
import { createError } from 'h3'
import { z } from 'zod'
import { db } from '../../database/client'
import { users } from '../../database/schema'
import { hashPassword, verifyPassword } from '../../utils/password'
import { requireUser } from '../../utils/session'
import { readBodyOrThrow } from '../../utils/validation'

const passwordSchema = z
  .object({
    currentPassword: z.string({ error: 'กรุณากรอกรหัสผ่านปัจจุบัน' }).min(1, 'กรุณากรอกรหัสผ่านปัจจุบัน'),
    newPassword: z
      .string({ error: 'กรุณากรอกรหัสผ่านใหม่' })
      .min(8, 'รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร')
      .max(128, 'รหัสผ่านใหม่ยาวเกินไป'),
  })
  .refine((value) => value.currentPassword !== value.newPassword, {
    message: 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านปัจจุบัน',
    path: ['newPassword'],
  })

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readBodyOrThrow(event, passwordSchema)

  const valid = await verifyPassword(body.currentPassword, user.passwordHash)
  if (!valid) {
    throw createError({ statusCode: 400, statusMessage: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' })
  }

  await db
    .update(users)
    .set({ passwordHash: await hashPassword(body.newPassword) })
    .where(eq(users.id, user.id))

  return { updated: true }
})
