import { and, eq } from 'drizzle-orm'
import { createError, getRouterParam, readBody } from 'h3'
import { z } from 'zod'
import { db } from '../../database/client'
import { portfolios, services } from '../../database/schema'
import { requireUser } from '../../utils/session'

const bodySchema = z.object({
  isActive: z.boolean({ error: 'กรุณาระบุสถานะการเผยแพร่' }),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสผลงาน' })
  }

  const parsed = bodySchema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: parsed.error.issues[0]?.message ?? 'ข้อมูลไม่ถูกต้อง',
    })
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
    tx.update(portfolios)
      .set({ isActive: parsed.data.isActive })
      .where(eq(portfolios.id, id))
      .run()

    tx.update(services)
      .set({ isActive: parsed.data.isActive })
      .where(eq(services.id, id))
      .run()
  })

  return { id, isActive: parsed.data.isActive }
})
