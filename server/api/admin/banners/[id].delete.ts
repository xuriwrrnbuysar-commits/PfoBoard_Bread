import { eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { db } from '../../../database/client'
import { siteBanners } from '../../../database/schema'
import { requireAdmin } from '../../../utils/session'
import { logAdminAction } from '../../../utils/admin'

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบแบนเนอร์ที่ต้องการลบ' })
  }

  const [existing] = await db.select().from(siteBanners).where(eq(siteBanners.id, id)).limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบแบนเนอร์นี้ในระบบ' })
  }

  await db.delete(siteBanners).where(eq(siteBanners.id, id))
  await logAdminAction(admin, 'ลบแบนเนอร์หน้าแรก', existing.title)

  return { deleted: true }
})
