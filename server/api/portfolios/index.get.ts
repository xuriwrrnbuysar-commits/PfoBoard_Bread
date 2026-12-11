import { and, desc, eq, gte, like, lte, or } from 'drizzle-orm'
import { createError, getQuery } from 'h3'
import { z } from 'zod'
import type { PortfolioListItem } from '#shared/types/portfolio'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import { portfolios, users } from '../../database/schema'

const querySchema = z.object({
  q: z.string().trim().max(100).optional().default(''),
  category: z.string().trim().max(50).optional().default(''),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  available: z
    .union([z.literal('true'), z.literal('false')])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
  sort: z.enum(['recommended', 'newest', 'popular']).optional().default('recommended'),
  limit: z.coerce.number().int().min(1).max(48).optional().default(24),
})

export default defineEventHandler(async (event): Promise<{ portfolios: PortfolioListItem[] }> => {
  await ensureDemoData()

  const parsed = querySchema.safeParse(getQuery(event))

  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: parsed.error.issues[0]?.message ?? 'พารามิเตอร์ค้นหาไม่ถูกต้อง',
    })
  }

  const { q, category, minPrice, maxPrice, available, sort, limit } = parsed.data
  const filters = [eq(portfolios.isActive, true)]

  if (category) {
    filters.push(eq(portfolios.category, category))
  }

  if (minPrice !== undefined) {
    filters.push(gte(portfolios.startingPrice, minPrice))
  }

  if (maxPrice !== undefined) {
    filters.push(lte(portfolios.startingPrice, maxPrice))
  }

  if (available === true) {
    filters.push(eq(portfolios.status, 'available'))
  }

  if (q) {
    const pattern = `%${q}%`
    const search = or(
      like(portfolios.title, pattern),
      like(portfolios.tags, pattern),
      like(users.displayName, pattern),
    )
    if (search) filters.push(search)
  }

  const orderBy =
    sort === 'newest'
      ? desc(portfolios.publishedAt)
      : sort === 'popular'
        ? desc(portfolios.likes)
        : desc(portfolios.likes)

  const rows = await db
    .select({
      id: portfolios.id,
      title: portfolios.title,
      tags: portfolios.tags,
      creator: users.displayName,
      likes: portfolios.likes,
      status: portfolios.status,
      category: portfolios.category,
      image: portfolios.coverImage,
      publishedAt: portfolios.publishedAt,
    })
    .from(portfolios)
    .innerJoin(users, eq(portfolios.creatorId, users.id))
    .where(and(...filters))
    .orderBy(orderBy)
    .limit(limit)

  return {
    portfolios: rows.map((row) => ({
      ...row,
      publishedAt: row.publishedAt.toISOString(),
    })),
  }
})
