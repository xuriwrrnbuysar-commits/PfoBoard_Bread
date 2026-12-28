import { and, asc, eq, inArray, or } from 'drizzle-orm'
import type { ConversationItem, ConversationsResponse } from '#shared/types/message'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import { conversationReads, jobRequests, messages, users } from '../../database/schema'
import { requireUser } from '../../utils/session'

export default defineEventHandler(async (event): Promise<ConversationsResponse> => {
  await ensureDemoData()

  const user = await requireUser(event)

  const orderRows = await db
    .select({
      id: jobRequests.id,
      code: jobRequests.code,
      title: jobRequests.title,
      status: jobRequests.status,
      stage: jobRequests.stage,
      totalStages: jobRequests.totalStages,
      creatorId: jobRequests.creatorId,
      clientId: jobRequests.clientId,
      clientName: jobRequests.clientName,
      createdAt: jobRequests.createdAt,
    })
    .from(jobRequests)
    .where(or(eq(jobRequests.creatorId, user.id), eq(jobRequests.clientId, user.id)))
    .orderBy(asc(jobRequests.createdAt))

  if (!orderRows.length) {
    return { conversations: [] }
  }

  const orderIds = orderRows.map((row) => row.id)

  const counterpartIds = Array.from(
    new Set(
      orderRows
        .map((row) => (row.creatorId === user.id ? row.clientId : row.creatorId))
        .filter((value): value is string => Boolean(value)),
    ),
  )

  const userRows = counterpartIds.length
    ? await db
        .select({
          id: users.id,
          username: users.username,
          displayName: users.displayName,
          avatarUrl: users.avatarUrl,
        })
        .from(users)
        .where(inArray(users.id, counterpartIds))
    : []

  const userMap = new Map(userRows.map((row) => [row.id, row]))

  const readRows = await db
    .select({
      orderId: conversationReads.orderId,
      lastReadAt: conversationReads.lastReadAt,
    })
    .from(conversationReads)
    .where(and(eq(conversationReads.userId, user.id), inArray(conversationReads.orderId, orderIds)))

  const readMap = new Map(readRows.map((row) => [row.orderId, row.lastReadAt.getTime()]))

  const messageRows = await db
    .select({
      orderId: messages.orderId,
      senderId: messages.senderId,
      body: messages.body,
      fileName: messages.fileName,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .where(inArray(messages.orderId, orderIds))
    .orderBy(asc(messages.createdAt))

  const lastMap = new Map<string, { text: string; at: Date }>()
  const unreadMap = new Map<string, number>()

  for (const row of messageRows) {
    const preview = row.body.trim() || (row.fileName ? `ส่งไฟล์ ${row.fileName}` : '')
    lastMap.set(row.orderId, { text: preview, at: row.createdAt })

    if (row.senderId !== user.id) {
      const readAt = readMap.get(row.orderId) ?? 0
      if (row.createdAt.getTime() > readAt) {
        unreadMap.set(row.orderId, (unreadMap.get(row.orderId) ?? 0) + 1)
      }
    }
  }

  const conversations: ConversationItem[] = orderRows
    .map((row) => {
      const counterpartId = row.creatorId === user.id ? row.clientId : row.creatorId
      const counterpart = counterpartId ? userMap.get(counterpartId) : undefined
      const last = lastMap.get(row.id)

      return {
        orderId: row.id,
        orderCode: row.code,
        orderTitle: row.title,
        counterpartName:
          counterpart?.displayName ?? (row.creatorId === user.id ? row.clientName : 'ผู้ว่าจ้าง'),
        counterpartUsername: counterpart?.username ?? '',
        counterpartAvatarUrl: counterpart?.avatarUrl ?? null,
        lastMessage: last?.text ?? 'ยังไม่มีข้อความ เริ่มทักทายกันได้เลย',
        lastMessageAt: last?.at.toISOString() ?? null,
        unreadCount: unreadMap.get(row.id) ?? 0,
      }
    })
    .sort((a, b) => {
      const aTime = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0
      const bTime = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0
      return bTime - aTime
    })

  return { conversations }
})
