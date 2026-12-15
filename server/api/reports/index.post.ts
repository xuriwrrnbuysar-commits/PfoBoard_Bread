import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { db } from '../../database/client'
import { reports } from '../../database/schema'
import { requireUser } from '../../utils/session'
import { readBodyOrThrow } from '../../utils/validation'

const bodySchema = z.object({
  targetType: z.enum(['user', 'portfolio', 'service', 'message'], {
    error: 'กรุณาเลือกประเภทที่ต้องการรายงาน',
  }),
  targetRef: z
    .string()
    .trim()
    .max(200, 'ข้อมูลอ้างอิงต้องไม่เกิน 200 ตัวอักษร')
    .optional()
    .default(''),
  reason: z
    .string({ error: 'กรุณาเลือกเหตุผล' })
    .trim()
    .min(1, 'กรุณาเลือกเหตุผล')
    .max(120, 'เหตุผลต้องไม่เกิน 120 ตัวอักษร'),
  detail: z
    .string()
    .trim()
    .max(1000, 'รายละเอียดต้องไม่เกิน 1000 ตัวอักษร')
    .optional()
    .default(''),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readBodyOrThrow(event, bodySchema)

  const id = randomUUID()

  await db.insert(reports).values({
    id,
    reporterId: user.id,
    targetType: body.targetType,
    targetRef: body.targetRef,
    reason: body.reason,
    detail: body.detail,
    status: 'pending',
  })

  return { id }
})
