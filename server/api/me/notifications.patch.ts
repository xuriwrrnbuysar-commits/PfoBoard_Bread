import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../database/client'
import { notifications } from '../../database/schema'
import { requireUser } from '../../utils/session'
import { readBodyOrThrow } from '../../utils/validation'

const bodySchema = z.object({
  id: z.string().trim().min(1).optional(),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readBodyOrThrow(event, bodySchema)

  if (body.id) {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, body.id), eq(notifications.userId, user.id)))
  } else {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, user.id))
  }

  return { updated: true }
})
