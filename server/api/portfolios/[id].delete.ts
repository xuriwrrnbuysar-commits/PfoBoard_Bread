import { and, eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { db } from '../../database/client'
import { portfolios, services } from '../../database/schema'
import { requireUser } from '../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสผลงาน' })
  }

  const [existing] = await db
    .select({ id: portfolios.id })
    .from(portfolios)
    .where(and(eq(portfolios.id, id), eq(portfolios.creatorId, user.id)))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบผลงานนี้ในบัญชีของคุณ' })
  }

  db.transaction((tx) => {
    tx.delete(services).where(eq(services.id, id)).run()
    tx.delete(portfolios).where(eq(portfolios.id, id)).run()
  })

  return { id, deleted: true }
})
