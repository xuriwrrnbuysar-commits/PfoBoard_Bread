import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { db } from '../../../database/client'
import { conversationReads, jobRequests } from '../../../database/schema'
import { requireUser } from '../../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const orderId = getRouterParam(event, 'orderId')

  if (!orderId) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสคำสั่งจ้าง' })
  }

  const [order] = await db
    .select({
      id: jobRequests.id,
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
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบการสนทนานี้ในบัญชีของคุณ' })
  }

  await db
    .insert(conversationReads)
    .values({
      id: randomUUID(),
      orderId,
      userId: user.id,
      lastReadAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [conversationReads.orderId, conversationReads.userId],
      set: { lastReadAt: new Date() },
    })

  return { read: true }
})
