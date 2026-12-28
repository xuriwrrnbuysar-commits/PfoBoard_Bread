import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { db } from '../../database/client'
import { collections } from '../../database/schema'
import { requireUser } from '../../utils/session'
import { readBodyOrThrow } from '../../utils/validation'

const bodySchema = z.object({
  name: z
    .string({ error: 'กรุณากรอกชื่อคอลเลกชัน' })
    .trim()
    .min(1, 'กรุณากรอกชื่อคอลเลกชัน')
    .max(60, 'ชื่อคอลเลกชันต้องไม่เกิน 60 ตัวอักษร'),
  description: z.string().trim().max(200, 'คำอธิบายต้องไม่เกิน 200 ตัวอักษร').optional().default(''),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readBodyOrThrow(event, bodySchema)

  const id = randomUUID()

  await db.insert(collections).values({
    id,
    userId: user.id,
    name: body.name,
    description: body.description,
  })

  return { id, name: body.name }
})
