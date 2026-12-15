import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { createError } from 'h3'
import { z } from 'zod'
import { db } from '../../../database/client'
import { tags } from '../../../database/schema'
import { requireAdmin } from '../../../utils/session'
import { readBodyOrThrow } from '../../../utils/validation'
import { logAdminAction } from '../../../utils/admin'

const bodySchema = z.object({
  name: z
    .string({ error: 'กรุณากรอกชื่อแท็ก' })
    .trim()
    .min(1, 'กรุณากรอกชื่อแท็ก')
    .max(30, 'ชื่อแท็กต้องไม่เกิน 30 ตัวอักษร'),
})

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const body = await readBodyOrThrow(event, bodySchema)

  const [existing] = await db
    .select({ id: tags.id })
    .from(tags)
    .where(eq(tags.name, body.name))
    .limit(1)

  if (existing) {
    throw createError({ statusCode: 409, statusMessage: 'มีแท็กนี้อยู่แล้ว' })
  }

  const id = randomUUID()
  await db.insert(tags).values({ id, name: body.name })
  await logAdminAction(admin, 'เพิ่มแท็ก', body.name)

  return { id, name: body.name }
})
