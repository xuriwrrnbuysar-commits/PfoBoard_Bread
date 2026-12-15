import { eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { z } from 'zod'
import type { AdminBannerItem } from '#shared/types/admin'
import { db } from '../../../database/client'
import { siteBanners } from '../../../database/schema'
import { requireAdmin } from '../../../utils/session'
import { readBodyOrThrow } from '../../../utils/validation'
import { logAdminAction } from '../../../utils/admin'

const bodySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'ชื่อแบนเนอร์ต้องมีอย่างน้อย 2 ตัวอักษร')
      .max(80, 'ชื่อแบนเนอร์ต้องไม่เกิน 80 ตัวอักษร')
      .optional(),
    subtitle: z
      .string()
      .trim()
      .max(160, 'คำอธิบายต้องไม่เกิน 160 ตัวอักษร')
      .optional(),
    imageUrl: z
      .string()
      .trim()
      .min(1, 'กรุณาเลือกรูปภาพแบนเนอร์')
      .max(500, 'ที่อยู่รูปภาพยาวเกินไป')
      .optional(),
    linkUrl: z
      .string()
      .trim()
      .max(300, 'ลิงก์ต้องไม่เกิน 300 ตัวอักษร')
      .refine(
        (value) => value === '' || value.startsWith('/') || value.startsWith('http://') || value.startsWith('https://'),
        'ลิงก์ต้องขึ้นต้นด้วย / หรือ http(s)://',
      )
      .optional(),
    status: z.enum(['draft', 'published'], { error: 'สถานะไม่ถูกต้อง' }).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'ไม่มีข้อมูลที่ต้องการแก้ไข' })

export default defineEventHandler(async (event): Promise<AdminBannerItem> => {
  const admin = await requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสแบนเนอร์' })
  }

  const body = await readBodyOrThrow(event, bodySchema)
  const [existing] = await db.select().from(siteBanners).where(eq(siteBanners.id, id)).limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบแบนเนอร์ที่ต้องการแก้ไข' })
  }

  const now = new Date()
  const next = {
    title: body.title ?? existing.title,
    subtitle: body.subtitle ?? existing.subtitle,
    imageUrl: body.imageUrl ?? existing.imageUrl,
    linkUrl: body.linkUrl ?? existing.linkUrl,
    status: body.status ?? existing.status,
    updatedAt: now,
  }

  await db.update(siteBanners).set(next).where(eq(siteBanners.id, id))

  if (body.status && body.status !== existing.status) {
    await logAdminAction(
      admin,
      body.status === 'published' ? 'เผยแพร่แบนเนอร์หน้าแรก' : 'เปลี่ยนแบนเนอร์เป็นฉบับร่าง',
      next.title,
    )
  } else {
    await logAdminAction(admin, 'แก้ไขแบนเนอร์หน้าแรก', next.title)
  }

  return {
    id,
    title: next.title,
    subtitle: next.subtitle,
    imageUrl: next.imageUrl,
    linkUrl: next.linkUrl,
    status: next.status,
    sortOrder: existing.sortOrder,
    updatedAt: now.toISOString(),
  }
})
