import { eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { db } from '../../../database/client'
import { tags } from '../../../database/schema'
import { requireAdmin } from '../../../utils/session'
import { logAdminAction } from '../../../utils/admin'

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบแท็กที่ต้องการลบ' })
  }

  const [existing] = await db.select().from(tags).where(eq(tags.id, id)).limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบแท็กนี้ในระบบ' })
  }

  await db.delete(tags).where(eq(tags.id, id))
  await logAdminAction(admin, 'ลบแท็ก', existing.name)

  return { deleted: true }
})
