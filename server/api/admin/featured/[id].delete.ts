import { eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { db } from '../../../database/client'
import { featuredItems } from '../../../database/schema'
import { requireAdmin } from '../../../utils/session'
import { logAdminAction } from '../../../utils/admin'

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรายการที่ต้องการลบ' })
  }

  const [existing] = await db.select().from(featuredItems).where(eq(featuredItems.id, id)).limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบรายการนี้ในระบบ' })
  }

  await db.delete(featuredItems).where(eq(featuredItems.id, id))
  await logAdminAction(
    admin,
    'ลบรายการแนะนำหน้าแรก',
    `${existing.type === 'creator' ? 'ครีเอเตอร์' : 'ผลงาน'}: ${existing.refId}`,
  )

  return { deleted: true }
})
