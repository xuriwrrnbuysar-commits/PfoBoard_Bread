import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { createError } from 'h3'
import { z } from 'zod'
import type { AdminFeaturedItem } from '#shared/types/admin'
import { categoryLabel } from '#shared/mock'
import { db } from '../../../database/client'
import { creatorProfiles, featuredItems, portfolios, users } from '../../../database/schema'
import { requireAdmin } from '../../../utils/session'
import { readBodyOrThrow } from '../../../utils/validation'
import { logAdminAction } from '../../../utils/admin'

const bodySchema = z.object({
  type: z.enum(['creator', 'portfolio'], { error: 'กรุณาเลือกประเภทที่ต้องการปักหมุด' }),
  refId: z
    .string({ error: 'กรุณาเลือกรายการที่ต้องการปักหมุด' })
    .trim()
    .min(1, 'กรุณาเลือกรายการที่ต้องการปักหมุด')
    .max(80, 'รหัสรายการไม่ถูกต้อง'),
  label: z
    .string()
    .trim()
    .max(80, 'ป้ายกำกับต้องไม่เกิน 80 ตัวอักษร')
    .optional()
    .default(''),
})

export default defineEventHandler(async (event): Promise<AdminFeaturedItem> => {
  const admin = await requireAdmin(event)
  const body = await readBodyOrThrow(event, bodySchema)

  const [duplicate] = await db
    .select({ id: featuredItems.id })
    .from(featuredItems)
    .where(and(eq(featuredItems.type, body.type), eq(featuredItems.refId, body.refId)))
    .limit(1)

  if (duplicate) {
    throw createError({ statusCode: 409, statusMessage: 'รายการนี้อยู่ในรายการแนะนำแล้ว' })
  }

  let title = ''
  let subtitle = ''
  let imageUrl: string | null = null
  let href = '/search'

  if (body.type === 'creator') {
    const [creator] = await db
      .select({
        displayName: users.displayName,
        username: users.username,
        avatarUrl: users.avatarUrl,
        specialties: creatorProfiles.specialties,
        coverImage: creatorProfiles.coverImage,
      })
      .from(users)
      .leftJoin(creatorProfiles, eq(creatorProfiles.userId, users.id))
      .where(eq(users.id, body.refId))
      .limit(1)

    if (!creator) {
      throw createError({ statusCode: 404, statusMessage: 'ไม่พบครีเอเตอร์ที่เลือก' })
    }

    title = creator.displayName
    subtitle = creator.specialties ?? ''
    imageUrl = creator.avatarUrl ?? creator.coverImage ?? null
    href = `/creators/${creator.username}`
  } else {
    const [portfolio] = await db
      .select({
        title: portfolios.title,
        category: portfolios.category,
        coverImage: portfolios.coverImage,
      })
      .from(portfolios)
      .where(eq(portfolios.id, body.refId))
      .limit(1)

    if (!portfolio) {
      throw createError({ statusCode: 404, statusMessage: 'ไม่พบผลงานที่เลือก' })
    }

    title = portfolio.title
    subtitle = categoryLabel(portfolio.category)
    imageUrl = portfolio.coverImage
    href = `/portfolio/${body.refId}`
  }

  const id = randomUUID()
  await db.insert(featuredItems).values({
    id,
    type: body.type,
    refId: body.refId,
    label: body.label,
    pinned: true,
  })

  await logAdminAction(
    admin,
    'ปักหมุดรายการแนะนำหน้าแรก',
    `${body.type === 'creator' ? 'ครีเอเตอร์' : 'ผลงาน'}: ${title}`,
  )

  return {
    id,
    type: body.type,
    refId: body.refId,
    label: body.label,
    title,
    subtitle,
    imageUrl,
    href,
    pinned: true,
  }
})
