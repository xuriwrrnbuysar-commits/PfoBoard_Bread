import { eq } from 'drizzle-orm'
import { db } from '../../database/client'
import { payoutAccounts } from '../../database/schema'
import { requireUser } from '../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  await db.delete(payoutAccounts).where(eq(payoutAccounts.userId, user.id))
  return { removed: true }
})
