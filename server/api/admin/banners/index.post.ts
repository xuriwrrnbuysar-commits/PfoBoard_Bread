import { randomUUID } from 'node:crypto'
import { count } from 'drizzle-orm'
import { z } from 'zod'
import type { AdminBannerItem } from '#shared/types/admin'
import { db } from '../../../database/client'
import { siteBanners } from '../../../database/schema'
import { requireAdmin } from '../../../utils/session'
import { readBodyOrThrow } from '../../../utils/validation'
import { logAdminAction } from '../../../utils/admin'

const linkRule = z
  .string()
  .trim()
  .max(300, 'ลิงก์ต้องไม่เกิน 300 ตัวอักษร')
  .refine(
    (value) => value === '' || value.startsWith('/') || value.startsWith('http://') || value.startsWith('https://'),
    'ลิงก์ต้องขึ้นต้นด้วย / หรือ http(s)://',
  )
  .optional()
  .default('')

const bodySchema = z.object({
  title: z
    .string({ error: 'กรุณากรอกชื่อแบนเนอร์' })
    .trim()
    .min(2, 'ชื่อแบนเนอร์ต้องมีอย่างน้อย 2 ตัวอักษร')
    .max(80, 'ชื่อแบนเนอร์ต้องไม่เกิน 80 ตัวอักษร'),
  subtitle: z
    .string()
    .trim()
    .max(160, 'คำอธิบายต้องไม่เกิน 160 ตัวอักษร')
    .optional()
    .default(''),
  imageUrl: z
    .string({ error: 'กรุณาเลือกรูปภาพแบนเนอร์' })
    .trim()
    .min(1, 'กรุณาเลือกรูปภาพแบนเนอร์')
    .max(500, 'ที่อยู่รูปภาพยาวเกินไป'),
  linkUrl: linkRule,
  status: z.enum(['draft', 'published'], { error: 'สถานะไม่ถูกต้อง' }).optional().default('draft'),
})

export default defineEventHandler(async (event): Promise<AdminBannerItem> => {
  const admin = await requireAdmin(event)
  const body = await readBodyOrThrow(event, bodySchema)

  const [total] = await db.select({ value: count() }).from(siteBanners)
  const now = new Date()
  const id = randomUUID()

  await db.insert(siteBanners).values({
    id,
    title: body.title,
    subtitle: body.subtitle,
    imageUrl: body.imageUrl,
    linkUrl: body.linkUrl,
    status: body.status,
    sortOrder: Number(total?.value ?? 0) + 1,
    createdAt: now,
    updatedAt: now,
  })

  await logAdminAction(
    admin,
    'เพิ่มแบนเนอร์หน้าแรก',
    `${body.title} (${body.status === 'published' ? 'เผยแพร่' : 'ฉบับร่าง'})`,
  )

  return {
    id,
    title: body.title,
    subtitle: body.subtitle,
    imageUrl: body.imageUrl,
    linkUrl: body.linkUrl,
    status: body.status,
    sortOrder: Number(total?.value ?? 0) + 1,
    updatedAt: now.toISOString(),
  }
})
