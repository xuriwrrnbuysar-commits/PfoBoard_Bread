import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { z } from 'zod'
import { db } from '../../../../database/client'
import { collectionItems, collections, portfolios } from '../../../../database/schema'
import { requireUser } from '../../../../utils/session'
import { readBodyOrThrow } from '../../../../utils/validation'

const bodySchema = z.object({
  portfolioId: z.string({ error: 'ไม่พบผลงานที่ต้องการบันทึก' }).trim().min(1),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const collectionId = getRouterParam(event, 'id')

  if (!collectionId) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบคอลเลกชัน' })
  }

  const body = await readBodyOrThrow(event, bodySchema)

  const [board] = await db
    .select({ id: collections.id })
    .from(collections)
    .where(and(eq(collections.id, collectionId), eq(collections.userId, user.id)))
    .limit(1)

  if (!board) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบคอลเลกชันนี้ในบัญชีของคุณ' })
  }

  const [portfolio] = await db
    .select({ id: portfolios.id })
    .from(portfolios)
    .where(eq(portfolios.id, body.portfolioId))
    .limit(1)

  if (!portfolio) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบผลงานนี้' })
  }

  await db
    .insert(collectionItems)
    .values({
      id: randomUUID(),
      collectionId,
      portfolioId: portfolio.id,
    })
    .onConflictDoNothing()

  await db.update(collections).set({ updatedAt: new Date() }).where(eq(collections.id, collectionId))

  return { saved: true }
})
