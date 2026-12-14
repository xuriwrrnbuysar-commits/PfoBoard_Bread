import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { z } from 'zod'
import { db } from '../../../../database/client'
import {
  jobRequests,
  notifications,
  orderStageComments,
} from '../../../../database/schema'
import { requireUser } from '../../../../utils/session'
import { readBodyOrThrow } from '../../../../utils/validation'

const bodySchema = z.object({
  stage: z.coerce.number().int().min(1, 'ไม่พบขั้นตอนที่ต้องการแสดงความคิดเห็น'),
  body: z
    .string({ error: 'กรุณากรอกความคิดเห็น' })
    .trim()
    .min(1, 'กรุณากรอกความคิดเห็น')
    .max(1000, 'ความคิดเห็นต้องไม่เกิน 1000 ตัวอักษร'),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const orderId = getRouterParam(event, 'id')

  if (!orderId) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสคำสั่งจ้าง' })
  }

  const payload = await readBodyOrThrow(event, bodySchema)

  const [order] = await db
    .select({
      id: jobRequests.id,
      code: jobRequests.code,
      status: jobRequests.status,
      stage: jobRequests.stage,
      totalStages: jobRequests.totalStages,
      creatorId: jobRequests.creatorId,
      clientId: jobRequests.clientId,
    })
    .from(jobRequests)
    .where(eq(jobRequests.id, orderId))
    .limit(1)

  if (!order) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบคำสั่งจ้างนี้' })
  }

  if (order.creatorId !== user.id && order.clientId !== user.id) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบคำสั่งจ้างนี้ในบัญชีของคุณ' })
  }

  if (payload.stage < 1 || payload.stage > order.totalStages) {
    throw createError({ statusCode: 409, statusMessage: 'ไม่พบขั้นตอนนี้ในคำสั่งจ้าง' })
  }

  if (payload.stage > order.stage && order.status !== 'completed') {
    throw createError({
      statusCode: 409,
      statusMessage: 'แสดงความคิดเห็นได้เฉพาะขั้นตอนที่เริ่มดำเนินการแล้ว',
    })
  }

  const id = randomUUID()

  await db.insert(orderStageComments).values({
    id,
    orderId,
    stage: payload.stage,
    userId: user.id,
    body: payload.body,
  })

  const recipientId = order.creatorId === user.id ? order.clientId : order.creatorId
  if (recipientId) {
    await db.insert(notifications).values({
      id: randomUUID(),
      userId: recipientId,
      type: 'comment',
      title: 'มีความคิดเห็นใหม่ในพื้นที่ทำงาน',
      body: `${payload.body.slice(0, 80)} • ${order.code}`,
      link: `/dashboard/orders/${orderId}/workspace`,
    })
  }

  return { id }
})
