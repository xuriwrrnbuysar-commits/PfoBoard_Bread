import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { z } from 'zod'
import { db } from '../../../database/client'
import { creatorProfiles, jobRequests, orderReviews } from '../../../database/schema'
import { requireUser } from '../../../utils/session'
import { readBodyOrThrow } from '../../../utils/validation'

const bodySchema = z.object({
  rating: z.coerce.number().int().min(1, 'กรุณาให้คะแนน 1–5 ดาว').max(5),
  quality: z.coerce.number().int().min(1, 'กรุณาให้คะแนนคุณภาพผลงาน').max(5),
  communication: z.coerce.number().int().min(1, 'กรุณาให้คะแนนการสื่อสาร').max(5),
  punctuality: z.coerce.number().int().min(1, 'กรุณาให้คะแนนความตรงต่อเวลา').max(5),
  tags: z.array(z.string().trim().min(1)).max(6, 'เลือกจุดเด่นได้ไม่เกิน 6 รายการ').default([]),
  comment: z
    .string()
    .trim()
    .max(1000, 'ความคิดเห็นต้องไม่เกิน 1000 ตัวอักษร')
    .optional()
    .default(''),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const orderId = getRouterParam(event, 'id')

  if (!orderId) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสคำสั่งจ้าง' })
  }

  const body = await readBodyOrThrow(event, bodySchema)

  const [order] = await db
    .select({
      id: jobRequests.id,
      creatorId: jobRequests.creatorId,
      clientId: jobRequests.clientId,
      status: jobRequests.status,
    })
    .from(jobRequests)
    .where(and(eq(jobRequests.id, orderId), eq(jobRequests.clientId, user.id)))
    .limit(1)

  if (!order) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบคำสั่งจ้างนี้ในบัญชีของคุณ' })
  }

  if (order.status !== 'completed') {
    throw createError({ statusCode: 409, statusMessage: 'ให้คะแนนได้หลังงานเสร็จสิ้นแล้วเท่านั้น' })
  }

  const [existing] = await db
    .select({ id: orderReviews.id })
    .from(orderReviews)
    .where(eq(orderReviews.orderId, orderId))
    .limit(1)

  if (existing) {
    throw createError({ statusCode: 409, statusMessage: 'คุณให้คะแนนคำสั่งจ้างนี้แล้ว' })
  }

  const id = randomUUID()

  await db.insert(orderReviews).values({
    id,
    orderId,
    creatorId: order.creatorId,
    clientId: user.id,
    rating: body.rating,
    quality: body.quality,
    communication: body.communication,
    punctuality: body.punctuality,
    tags: JSON.stringify(body.tags),
    comment: body.comment,
  })

  const reviews = await db
    .select({ rating: orderReviews.rating })
    .from(orderReviews)
    .where(eq(orderReviews.creatorId, order.creatorId))

  const average =
    reviews.reduce((sum, item) => sum + item.rating, 0) / Math.max(1, reviews.length)

  await db
    .update(creatorProfiles)
    .set({ rating: Math.round(average * 10) / 10 })
    .where(eq(creatorProfiles.userId, order.creatorId))

  return { id }
})
