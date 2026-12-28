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
  jobRequests,
  orderReviews,
  portfolios,
  serviceReviews,
  services,
  users,
} from '../../database/schema'
import {
  calculateCreatorRating,
  formatOrderReviewText,
} from '../../utils/reviews'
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

  const [rows, [followerRow], isFollowingRow, seededReviewRows, orderReviewRows, ratingStats] =
    await Promise.all([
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
      db
        .select({
          id: orderReviews.id,
          serviceId: jobRequests.serviceId,
          serviceTitle: services.title,
          author: users.displayName,
          project: jobRequests.clientProject,
          rating: orderReviews.rating,
          comment: orderReviews.comment,
          tags: orderReviews.tags,
          createdAt: orderReviews.createdAt,
        })
        .from(orderReviews)
        .innerJoin(jobRequests, eq(jobRequests.id, orderReviews.orderId))
        .innerJoin(users, eq(users.id, orderReviews.clientId))
        .leftJoin(services, eq(services.id, jobRequests.serviceId))
        .where(eq(orderReviews.creatorId, creator.id))
        .orderBy(desc(orderReviews.createdAt))
        .limit(12),
      calculateCreatorRating(creator.id),
    ])

  const items: CreatorPortfolioSummary[] = rows.map((row) => ({
    ...row,
    publishedAt: row.publishedAt.toISOString(),
  }))

  const reviews: CreatorReview[] = [
    ...orderReviewRows.map((row) => ({
      id: row.id,
      serviceId: row.serviceId,
      serviceTitle: row.serviceTitle ?? 'บริการของครีเอเตอร์',
      author: row.author,
      project: row.project,
      rating: row.rating,
      text: formatOrderReviewText(row.comment, row.tags),
      verified: true,
      createdAt: row.createdAt.toISOString(),
    })),
    ...seededReviewRows.map((row) => ({
      ...row,
      text: row.text,
      verified: false,
      createdAt: row.createdAt.toISOString(),
    })),
  ]
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, 12)

  return {
    creator: {
      ...creator,
      portfolioCount: items.length,
      followerCount: Number(followerRow?.value ?? 0),
      reviewCount: ratingStats.reviewCount,
      isFollowing: isFollowingRow.length > 0,
    },
    portfolios: items,
    reviews,
  }
})
