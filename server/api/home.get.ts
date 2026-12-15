import { and, asc, avg, count, desc, eq, inArray, sql } from 'drizzle-orm'
import type { HomeResponse, HomeFeaturedCreator, HomeFeaturedPortfolio } from '#shared/types/home'
import { db } from '../database/client'
import { ensureDemoData } from '../database/seed'
import {
  creatorProfiles,
  featuredItems,
  portfolios,
  siteBanners,
  users,
} from '../database/schema'
import { listPublicCategories } from '../utils/categories'

export default defineEventHandler(async (): Promise<HomeResponse> => {
  await ensureDemoData()

  const [bannerRows, publicCategories, featuredRows, [creatorCount], [portfolioCount], [ratingRow]] =
    await Promise.all([
      db
        .select({
          id: siteBanners.id,
          title: siteBanners.title,
          subtitle: siteBanners.subtitle,
          imageUrl: siteBanners.imageUrl,
          linkUrl: siteBanners.linkUrl,
        })
        .from(siteBanners)
        .where(eq(siteBanners.status, 'published'))
        .orderBy(asc(siteBanners.sortOrder), desc(siteBanners.updatedAt))
        .limit(6),
      listPublicCategories(),
      db
        .select({
          id: featuredItems.id,
          type: featuredItems.type,
          refId: featuredItems.refId,
          label: featuredItems.label,
        })
        .from(featuredItems)
        .where(eq(featuredItems.pinned, true))
        .orderBy(asc(featuredItems.createdAt)),
      db
        .select({ value: count() })
        .from(users)
        .innerJoin(creatorProfiles, eq(creatorProfiles.userId, users.id))
        .where(eq(users.role, 'creator')),
      db.select({ value: count() }).from(portfolios).where(eq(portfolios.isActive, true)),
      db.select({ value: avg(creatorProfiles.rating) }).from(creatorProfiles),
    ])

  const featuredCreatorIds = featuredRows
    .filter((row) => row.type === 'creator')
    .map((row) => row.refId)
  const featuredPortfolioIds = featuredRows
    .filter((row) => row.type === 'portfolio')
    .map((row) => row.refId)

  const [creatorRows, portfolioRows] = await Promise.all([
    featuredCreatorIds.length
      ? db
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
          .where(and(eq(users.role, 'creator'), inArray(users.id, featuredCreatorIds)))
      : Promise.resolve([]),
    featuredPortfolioIds.length
      ? db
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
          .where(and(eq(portfolios.isActive, true), inArray(portfolios.id, featuredPortfolioIds)))
      : Promise.resolve([]),
  ])

  const creatorMap = new Map(creatorRows.map((row) => [row.id, row]))
  const portfolioMap = new Map(portfolioRows.map((row) => [row.id, row]))

  const featuredCreators: HomeFeaturedCreator[] = []
  const featuredPortfolios: HomeFeaturedPortfolio[] = []

  for (const row of featuredRows) {
    if (row.type === 'creator') {
      const creator = creatorMap.get(row.refId)
      if (!creator) continue
      featuredCreators.push({
        ...creator,
        portfolioCount: Number(creator.portfolioCount ?? 0),
        featuredId: row.id,
        label: row.label,
      })
      continue
    }

    const portfolio = portfolioMap.get(row.refId)
    if (!portfolio) continue
    featuredPortfolios.push({
      ...portfolio,
      publishedAt: portfolio.publishedAt.toISOString(),
      featuredId: row.id,
      label: row.label,
    })
  }

  return {
    banners: bannerRows,
    categories: publicCategories,
    featuredCreators,
    featuredPortfolios,
    stats: {
      creators: Number(creatorCount?.value ?? 0),
      portfolios: Number(portfolioCount?.value ?? 0),
      averageRating: Math.round(Number(ratingRow?.value ?? 0) * 10) / 10,
    },
  }
})
