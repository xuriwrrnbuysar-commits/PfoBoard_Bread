import { eq } from 'drizzle-orm'
import type { AccountSettingsResponse } from '#shared/types/settings'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import { userSettings, users } from '../../database/schema'
import { requireUser } from '../../utils/session'

export default defineEventHandler(async (event): Promise<AccountSettingsResponse> => {
  await ensureDemoData()

  const user = await requireUser(event)

  let [settings] = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, user.id))
    .limit(1)

  if (!settings) {
    await db
      .insert(userSettings)
      .values({ userId: user.id })
      .onConflictDoNothing()
    ;[settings] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, user.id))
      .limit(1)
  }

  const [account] = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1)

  return {
    settings: {
      email: account?.email ?? user.email,
      notifyMessages: settings?.notifyMessages ?? true,
      notifyUpdates: settings?.notifyUpdates ?? true,
      notifyNews: settings?.notifyNews ?? false,
    },
  }
})
