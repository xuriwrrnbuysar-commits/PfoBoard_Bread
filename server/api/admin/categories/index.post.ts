import { count, eq } from 'drizzle-orm'
import { createError } from 'h3'
import { z } from 'zod'
import type { AdminCategoryItem } from '#shared/types/admin'
import { db } from '../../../database/client'
import { categories } from '../../../database/schema'
import { requireAdmin } from '../../../utils/session'
import { readBodyOrThrow } from '../../../utils/validation'
import { logAdminAction } from '../../../utils/admin'

const bodySchema = z.object({
  name: z
    .string({ error: 'กรุณากรอกชื่อหมวดหมู่' })
    .trim()
    .min(2, 'ชื่อหมวดหมู่ต้องมีอย่างน้อย 2 ตัวอักษร')
    .max(60, 'ชื่อหมวดหมู่ต้องไม่เกิน 60 ตัวอักษร'),
  description: z
    .string()
    .trim()
    .max(200, 'คำอธิบายต้องไม่เกิน 200 ตัวอักษร')
    .optional()
    .default(''),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{2,40}$/, 'รหัสหมวดหมู่ใช้ได้เฉพาะ a-z, 0-9 และ - (2-40 ตัวอักษร)')
    .optional(),
})

export default defineEventHandler(async (event): Promise<AdminCategoryItem> => {
  const admin = await requireAdmin(event)
  const body = await readBodyOrThrow(event, bodySchema)

  const id = body.slug || `custom-${Date.now().toString(36)}`

  const [existing] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1)

  if (existing) {
    throw createError({ statusCode: 409, statusMessage: 'มีหมวดหมู่รหัสนี้อยู่แล้ว' })
  }

  const [total] = await db.select({ value: count() }).from(categories)

  await db.insert(categories).values({
    id,
    name: body.name,
    description: body.description,
    active: true,
    sortOrder: Number(total?.value ?? 0) + 1,
  })

  await logAdminAction(admin, 'เพิ่มหมวดหมู่ผลงาน', body.name)

  return {
    id,
    name: body.name,
    description: body.description,
    active: true,
    portfolioCount: 0,
  }
})
