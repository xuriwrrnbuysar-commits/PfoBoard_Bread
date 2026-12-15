import { and, eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { db } from '../../../database/client'
import { userBlocks } from '../../../database/schema'
import { requireUser } from '../../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรายการที่ต้องการปลดบล็อก' })
  }

  const [existing] = await db
    .select({ id: userBlocks.id })
    .from(userBlocks)
    .where(and(eq(userBlocks.id, id), eq(userBlocks.blockerId, user.id)))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบรายการนี้ในบัญชีของคุณ' })
  }

  await db.delete(userBlocks).where(eq(userBlocks.id, id))

  return { unblocked: true }
})
