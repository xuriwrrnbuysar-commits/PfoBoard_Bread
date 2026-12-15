import { eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { z } from 'zod'
import type { AdminCategoryItem } from '#shared/types/admin'
import { db } from '../../../database/client'
import { categories } from '../../../database/schema'
import { requireAdmin } from '../../../utils/session'
import { readBodyOrThrow } from '../../../utils/validation'
import { logAdminAction } from '../../../utils/admin'

const bodySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'ชื่อหมวดหมู่ต้องมีอย่างน้อย 2 ตัวอักษร')
      .max(60, 'ชื่อหมวดหมู่ต้องไม่เกิน 60 ตัวอักษร')
      .optional(),
    description: z
      .string()
      .trim()
      .max(200, 'คำอธิบายต้องไม่เกิน 200 ตัวอักษร')
      .optional(),
    active: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'ไม่มีข้อมูลที่ต้องการแก้ไข' })

export default defineEventHandler(async (event): Promise<AdminCategoryItem> => {
  const admin = await requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสหมวดหมู่' })
  }

  const body = await readBodyOrThrow(event, bodySchema)

  const [existing] = await db.select().from(categories).where(eq(categories.id, id)).limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบหมวดหมู่ที่ต้องการแก้ไข' })
  }

  await db
    .update(categories)
    .set({
      name: body.name ?? existing.name,
      description: body.description ?? existing.description,
      active: body.active ?? existing.active,
    })
    .where(eq(categories.id, id))

  const active = body.active ?? existing.active
  const name = body.name ?? existing.name
  const description = body.description ?? existing.description

  const actions: string[] = []
  if (body.name !== undefined && body.name !== existing.name) actions.push('เปลี่ยนชื่อหมวดหมู่')
  if (body.description !== undefined && body.description !== existing.description) actions.push('แก้ไขคำอธิบายหมวดหมู่')
  if (body.active !== undefined && body.active !== existing.active) {
    actions.push(active ? 'แสดงหมวดหมู่ผลงาน' : 'ซ่อนหมวดหมู่ผลงาน')
  }

  await logAdminAction(
    admin,
    actions[0] ?? 'แก้ไขหมวดหมู่ผลงาน',
    `${name}${active ? '' : ' (ซ่อนอยู่)'}`,
  )

  return {
    id,
    name,
    description,
    active,
    portfolioCount: 0,
  }
})
