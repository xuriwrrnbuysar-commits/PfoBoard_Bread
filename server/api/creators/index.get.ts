import { and, desc, eq, like, or, sql } from 'drizzle-orm'
import { createError, getQuery } from 'h3'
import { z } from 'zod'
import type { CreatorListItem, CreatorListResponse } from '#shared/types/creator'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import { creatorProfiles, portfolios, users } from '../../database/schema'

const querySchema = z.object({
  q: z.string().trim().max(100).optional().default(''),
  available: z
    .union([z.literal('true'), z.literal('false')])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
  limit: z.coerce.number().int().min(1).max(48).optional().default(24),
})

export default defineEventHandler(async (event): Promise<CreatorListResponse> => {
  await ensureDemoData()

  const parsed = querySchema.safeParse(getQuery(event))

  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: parsed.error.issues[0]?.message ?? 'พารามิเตอร์ค้นหาไม่ถูกต้อง',
    })
  }

  const { q, available, limit } = parsed.data
  const filters = [eq(users.role, 'creator')]

  if (available !== undefined) {
    filters.push(eq(creatorProfiles.available, available))
  }

  if (q) {
    const pattern = `%${q}%`
    const search = or(
      like(users.displayName, pattern),
      like(users.username, pattern),
      like(creatorProfiles.specialties, pattern),
      like(users.bio, pattern),
    )
    if (search) filters.push(search)
  }

  const rows = await db
    .select({
      id: users.id,
      username: users.username,
      name: users.displayName,
      avatarUrl: users.avatarUrl,
      bio: users.bio,
      specialties: creatorProfiles.specialties,
      rating: creatorProfiles.rating,
      completedJobs: creatorProfiles.completedJobs,
      responseTime: creatorProfiles.responseTime,
      startingPrice: creatorProfiles.startingPrice,
      available: creatorProfiles.available,
      coverImage: creatorProfiles.coverImage,
      portfolioCount: sql<number>`(
        SELECT COUNT(*) FROM ${portfolios}
        WHERE ${portfolios.creatorId} = ${users.id} AND ${portfolios.isActive} = 1
      )`,
    })
    .from(users)
    .innerJoin(creatorProfiles, eq(creatorProfiles.userId, users.id))
    .where(and(...filters))
    .orderBy(desc(creatorProfiles.rating), desc(creatorProfiles.completedJobs))
    .limit(limit)

  const creators: CreatorListItem[] = rows.map((row) => ({
    ...row,
    portfolioCount: Number(row.portfolioCount ?? 0),
  }))

  return { creators }
})
