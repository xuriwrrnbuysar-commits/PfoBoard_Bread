import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../database/client'
import { userSettings } from '../../database/schema'
import { requireUser } from '../../utils/session'
import { readBodyOrThrow } from '../../utils/validation'

const settingsSchema = z.object({
  notifyMessages: z.boolean().optional(),
  notifyUpdates: z.boolean().optional(),
  notifyNews: z.boolean().optional(),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readBodyOrThrow(event, settingsSchema)

  const update: Record<string, boolean> = {}
  if (typeof body.notifyMessages === 'boolean') update.notifyMessages = body.notifyMessages
  if (typeof body.notifyUpdates === 'boolean') update.notifyUpdates = body.notifyUpdates
  if (typeof body.notifyNews === 'boolean') update.notifyNews = body.notifyNews

  if (!Object.keys(update).length) {
    return { updated: false }
  }

  await db
    .insert(userSettings)
    .values({
      userId: user.id,
      notifyMessages: body.notifyMessages ?? true,
      notifyUpdates: body.notifyUpdates ?? true,
      notifyNews: body.notifyNews ?? false,
    })
    .onConflictDoUpdate({
      target: userSettings.userId,
      set: update,
    })

  return { updated: true }
})
