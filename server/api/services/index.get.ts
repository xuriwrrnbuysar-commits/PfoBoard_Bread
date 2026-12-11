import { and, desc, eq, like, or } from 'drizzle-orm'
import { createError, getQuery } from 'h3'
import { z } from 'zod'
import type { ServiceListItem } from '#shared/types/service'
import { db } from '../../database/client'
import { services, users } from '../../database/schema'

const querySchema = z.object({
  q: z.string().trim().max(100).optional().default(''),
  category: z.string().trim().max(50).optional().default(''),
  limit: z.coerce.number().int().min(1).max(24).optional().default(8),
})

export default defineEventHandler(async (event): Promise<{ services: ServiceListItem[] }> => {
  const parsed = querySchema.safeParse(getQuery(event))

  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: parsed.error.issues[0]?.message ?? 'พารามิเตอร์ค้นหาไม่ถูกต้อง',
    })
  }

  const { q, category, limit } = parsed.data
  const filters = [eq(services.isActive, true)]

  if (category) {
    filters.push(eq(services.category, category))
  }

  if (q) {
    const pattern = `%${q}%`
    const search = or(like(services.title, pattern), like(users.displayName, pattern))
    if (search) filters.push(search)
  }

  const rows = await db
    .select({
      id: services.id,
      title: services.title,
      category: services.category,
      price: services.price,
      rating: services.rating,
      reviewCount: services.reviewCount,
      badge: services.badge,
      imageUrl: services.imageUrl,
      creatorName: users.displayName,
      creatorAvatarUrl: users.avatarUrl,
      createdAt: services.createdAt,
    })
    .from(services)
    .innerJoin(users, eq(services.creatorId, users.id))
    .where(and(...filters))
    .orderBy(desc(services.rating), desc(services.reviewCount))
    .limit(limit)

  return {
    services: rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    })),
  }
})
