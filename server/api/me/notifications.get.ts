import { desc, eq } from 'drizzle-orm'
import type { NotificationsResponse } from '#shared/types/notification'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import { notifications, transactions } from '../../database/schema'
import { requireUser } from '../../utils/session'

export default defineEventHandler(async (event): Promise<NotificationsResponse> => {
  await ensureDemoData()

  const user = await requireUser(event)

  const notificationRows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.createdAt))

  const transactionRows = await db
    .select()
    .from(transactions)
    .where(eq(transactions.userId, user.id))
    .orderBy(desc(transactions.createdAt))

  return {
    notifications: notificationRows.map((row) => ({
      id: row.id,
      type: row.type,
      title: row.title,
      body: row.body,
      link: row.link,
      isRead: row.isRead,
      createdAt: row.createdAt.toISOString(),
    })),
    transactions: transactionRows.map((row) => ({
      id: row.id,
      code: row.code,
      orderCode: row.orderCode,
      label: row.label,
      amount: row.amount,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
    })),
    unreadCount: notificationRows.filter((row) => !row.isRead).length,
  }
})
