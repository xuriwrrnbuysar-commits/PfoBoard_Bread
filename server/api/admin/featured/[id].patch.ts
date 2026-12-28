import { eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { z } from 'zod'
import { db } from '../../../database/client'
import { featuredItems } from '../../../database/schema'
import { requireAdmin } from '../../../utils/session'
import { readBodyOrThrow } from '../../../utils/validation'
import { logAdminAction } from '../../../utils/admin'

const bodySchema = z.object({
  pinned: z.boolean({ error: 'สถานะการปักหมุดไม่ถูกต้อง' }),
})

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรายการที่ต้องการแก้ไข' })
  }

  const body = await readBodyOrThrow(event, bodySchema)
  const [existing] = await db.select().from(featuredItems).where(eq(featuredItems.id, id)).limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบรายการนี้ในระบบ' })
  }

  await db.update(featuredItems).set({ pinned: body.pinned }).where(eq(featuredItems.id, id))
  await logAdminAction(
    admin,
    body.pinned ? 'ปักหมุดรายการแนะนำหน้าแรก' : 'ยกเลิกการปักหมุดรายการแนะนำ',
    `${existing.type === 'creator' ? 'ครีเอเตอร์' : 'ผลงาน'}: ${existing.refId}`,
  )

  return { id, pinned: body.pinned }
})
