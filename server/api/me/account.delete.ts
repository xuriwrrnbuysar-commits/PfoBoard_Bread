import { eq } from 'drizzle-orm'
import { createError } from 'h3'
import { z } from 'zod'
import { db } from '../../database/client'
import { users } from '../../database/schema'
import { verifyPassword } from '../../utils/password'
import { destroyUserSession, requireUser } from '../../utils/session'
import { readBodyOrThrow } from '../../utils/validation'

const deleteSchema = z.object({
  password: z.string({ error: 'กรุณากรอกรหัสผ่านเพื่อยืนยัน' }).min(1, 'กรุณากรอกรหัสผ่านเพื่อยืนยัน'),
  confirmation: z
    .string({ error: 'กรุณาพิมพ์คำยืนยัน' })
    .trim()
    .refine((value) => value === 'ลบบัญชี', 'กรุณาพิมพ์ “ลบบัญชี” เพื่อยืนยัน'),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readBodyOrThrow(event, deleteSchema)

  const valid = await verifyPassword(body.password, user.passwordHash)
  if (!valid) {
    throw createError({ statusCode: 400, statusMessage: 'รหัสผ่านไม่ถูกต้อง' })
  }

  await destroyUserSession(event)
  await db.delete(users).where(eq(users.id, user.id))

  return { deleted: true }
})
