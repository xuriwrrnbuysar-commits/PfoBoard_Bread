import { asc, eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import type { ChatMessage, MessagesResponse } from '#shared/types/message'
import { db } from '../../../database/client'
import { ensureDemoData } from '../../../database/seed'
import { jobRequests, messages, users } from '../../../database/schema'
import { requireUser } from '../../../utils/session'

export default defineEventHandler(async (event): Promise<MessagesResponse> => {
  await ensureDemoData()

  const user = await requireUser(event)
  const orderId = getRouterParam(event, 'orderId')

  if (!orderId) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสคำสั่งจ้าง' })
  }

  const [order] = await db
    .select({
      id: jobRequests.id,
      code: jobRequests.code,
      title: jobRequests.title,
      creatorId: jobRequests.creatorId,
      clientId: jobRequests.clientId,
      clientName: jobRequests.clientName,
      creatorName: users.displayName,
      creatorUsername: users.username,
      creatorAvatarUrl: users.avatarUrl,
    })
    .from(jobRequests)
    .innerJoin(users, eq(jobRequests.creatorId, users.id))
    .where(eq(jobRequests.id, orderId))
    .limit(1)

  if (!order) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบคำสั่งจ้างนี้' })
  }

  const isCreator = order.creatorId === user.id
  const isClient = order.clientId === user.id

  if (!isCreator && !isClient) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบการสนทนานี้ในบัญชีของคุณ' })
  }

  let counterpartName = order.creatorName
  let counterpartUsername = order.creatorUsername
  let counterpartAvatarUrl: string | null = order.creatorAvatarUrl

  if (isCreator) {
    counterpartName = order.clientName
    counterpartUsername = ''
    counterpartAvatarUrl = null

    if (order.clientId) {
      const [client] = await db
        .select({
          username: users.username,
          displayName: users.displayName,
          avatarUrl: users.avatarUrl,
        })
        .from(users)
        .where(eq(users.id, order.clientId))
        .limit(1)

      if (client) {
        counterpartName = client.displayName
        counterpartUsername = client.username
        counterpartAvatarUrl = client.avatarUrl
      }
    }
  }

  const rows = await db
    .select({
      id: messages.id,
      body: messages.body,
      senderId: messages.senderId,
      senderName: users.displayName,
      fileName: messages.fileName,
      mimeType: messages.mimeType,
      sizeBytes: messages.sizeBytes,
      dataUrl: messages.dataUrl,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .innerJoin(users, eq(messages.senderId, users.id))
    .where(eq(messages.orderId, orderId))
    .orderBy(asc(messages.createdAt))

  const items: ChatMessage[] = rows.map((row) => ({
    id: row.id,
    body: row.body,
    isMine: row.senderId === user.id,
    senderName: row.senderName,
    fileName: row.fileName,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    downloadUrl: row.dataUrl,
    createdAt: row.createdAt.toISOString(),
  }))

  return {
    orderId: order.id,
    orderCode: order.code,
    orderTitle: order.title,
    counterpartName,
    counterpartUsername,
    counterpartAvatarUrl,
    viewerRole: isCreator ? 'creator' : 'client',
    messages: items,
  }
})
