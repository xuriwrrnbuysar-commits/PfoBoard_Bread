import { eq, ne, and } from 'drizzle-orm'
import { createError } from 'h3'
import { z } from 'zod'
import { db } from '../../database/client'
import { users } from '../../database/schema'
import { verifyPassword } from '../../utils/password'
import { requireUser } from '../../utils/session'
import { readBodyOrThrow } from '../../utils/validation'

const emailSchema = z.object({
  email: z
    .email('รูปแบบอีเมลไม่ถูกต้อง')
    .max(254, 'อีเมลยาวเกินไป')
    .transform((value) => value.toLowerCase()),
  password: z.string({ error: 'กรุณากรอกรหัสผ่านเพื่อยืนยัน' }).min(1, 'กรุณากรอกรหัสผ่านเพื่อยืนยัน'),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readBodyOrThrow(event, emailSchema)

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

  await db.update(users).set({ email: body.email }).where(eq(users.id, user.id))

  return { email: body.email }
})
