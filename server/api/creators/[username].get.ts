import { and, desc, eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import type {
  CreatorPortfolioSummary,
  CreatorProfileResponse,
} from '#shared/types/creator'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import { creatorProfiles, portfolios, users } from '../../database/schema'

export default defineEventHandler(async (event): Promise<CreatorProfileResponse> => {
  await ensureDemoData()

  const username = getRouterParam(event, 'username')

  if (!username) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบชื่อผู้ใช้ครีเอเตอร์' })
  }

  const [creator] = await db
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
    })
    .from(users)
    .innerJoin(creatorProfiles, eq(creatorProfiles.userId, users.id))
    .where(and(eq(users.username, username), eq(users.role, 'creator')))
    .limit(1)

  if (!creator) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบครีเอเตอร์รายนี้' })
  }

  const rows = await db
    .select({
      id: portfolios.id,
      title: portfolios.title,
      tags: portfolios.tags,
      category: portfolios.category,
      image: portfolios.coverImage,
      likes: portfolios.likes,
      startingPrice: portfolios.startingPrice,
      publishedAt: portfolios.publishedAt,
    })
    .from(portfolios)
    .where(and(eq(portfolios.creatorId, creator.id), eq(portfolios.isActive, true)))
    .orderBy(desc(portfolios.publishedAt))

  const items: CreatorPortfolioSummary[] = rows.map((row) => ({
    ...row,
    publishedAt: row.publishedAt.toISOString(),
  }))

  return {
    creator: { ...creator, portfolioCount: items.length },
    portfolios: items,
  }
})
