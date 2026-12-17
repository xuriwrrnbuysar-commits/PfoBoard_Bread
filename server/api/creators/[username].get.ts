import { and, count, desc, eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import type {
  CreatorPortfolioSummary,
  CreatorProfileResponse,
  CreatorReview,
} from '#shared/types/creator'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import {
  creatorProfiles,
  follows,
  portfolios,
  serviceReviews,
  services,
  users,
} from '../../database/schema'
import { getCurrentUser } from '../../utils/session'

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

  const viewer = await getCurrentUser(event)

  const [rows, [followerRow], isFollowingRow, reviewRows] = await Promise.all([
    db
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
      .orderBy(desc(portfolios.publishedAt)),
    db
      .select({ value: count() })
      .from(follows)
      .where(eq(follows.followingId, creator.id)),
    viewer
      ? db
          .select({ id: follows.id })
          .from(follows)
          .where(and(eq(follows.followerId, viewer.id), eq(follows.followingId, creator.id)))
          .limit(1)
      : Promise.resolve([]),
    db
      .select({
        id: serviceReviews.id,
        serviceId: serviceReviews.serviceId,
        serviceTitle: services.title,
        author: serviceReviews.author,
        project: serviceReviews.project,
        rating: serviceReviews.rating,
        text: serviceReviews.text,
        createdAt: serviceReviews.createdAt,
      })
      .from(serviceReviews)
      .innerJoin(services, eq(services.id, serviceReviews.serviceId))
      .where(and(eq(services.creatorId, creator.id), eq(services.isActive, true)))
      .orderBy(desc(serviceReviews.createdAt))
      .limit(12),
  ])

  const items: CreatorPortfolioSummary[] = rows.map((row) => ({
    ...row,
    publishedAt: row.publishedAt.toISOString(),
  }))

  const reviews: CreatorReview[] = reviewRows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
  }))

  return {
    creator: {
      ...creator,
      portfolioCount: items.length,
      followerCount: Number(followerRow?.value ?? 0),
      isFollowing: isFollowingRow.length > 0,
    },
    portfolios: items,
    reviews,
  }
})
