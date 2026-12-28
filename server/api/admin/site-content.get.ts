import { asc, desc, eq } from 'drizzle-orm'
import type {
  AdminBannerItem,
  AdminFeaturedItem,
  AdminSiteContentResponse,
} from '#shared/types/admin'
import { categoryLabel } from '#shared/mock'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import {
  creatorProfiles,
  featuredItems,
  portfolios,
  siteBanners,
  users,
} from '../../database/schema'
import { requireAdmin } from '../../utils/session'

export default defineEventHandler(async (event): Promise<AdminSiteContentResponse> => {
  await ensureDemoData()
  await requireAdmin(event)

  const [bannerRows, featuredRows, creatorOptions, portfolioOptions] = await Promise.all([
    db
      .select()
      .from(siteBanners)
      .orderBy(asc(siteBanners.sortOrder), desc(siteBanners.updatedAt)),
    db.select().from(featuredItems).orderBy(asc(featuredItems.createdAt)),
    db
      .select({ id: users.id, name: users.displayName, username: users.username })
      .from(users)
      .where(eq(users.role, 'creator'))
      .orderBy(asc(users.displayName)),
    db
      .select({ id: portfolios.id, title: portfolios.title })
      .from(portfolios)
      .orderBy(desc(portfolios.publishedAt)),
  ])

  const creatorRows = await db
    .select({
      userId: creatorProfiles.userId,
      specialties: creatorProfiles.specialties,
      coverImage: creatorProfiles.coverImage,
      displayName: users.displayName,
      username: users.username,
      avatarUrl: users.avatarUrl,
    })
    .from(creatorProfiles)
    .innerJoin(users, eq(creatorProfiles.userId, users.id))
  const creatorMap = new Map(creatorRows.map((row) => [row.userId, row]))

  const portfolioRows = await db
    .select({
      id: portfolios.id,
      title: portfolios.title,
      category: portfolios.category,
      coverImage: portfolios.coverImage,
    })
    .from(portfolios)
  const portfolioMap = new Map(portfolioRows.map((row) => [row.id, row]))

  const banners: AdminBannerItem[] = bannerRows.map((row) => ({
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    imageUrl: row.imageUrl,
    linkUrl: row.linkUrl,
    status: row.status,
    sortOrder: row.sortOrder,
    updatedAt: row.updatedAt.toISOString(),
  }))

  const featured: AdminFeaturedItem[] = featuredRows.map((row) => {
    if (row.type === 'creator') {
      const creator = creatorMap.get(row.refId)
      return {
        id: row.id,
        type: row.type,
        refId: row.refId,
        label: row.label,
        title: creator?.displayName ?? 'ครีเอเตอร์',
        subtitle: creator?.specialties ?? '',
        imageUrl: creator?.avatarUrl ?? creator?.coverImage ?? null,
        href: creator ? `/creators/${creator.username}` : '/search',
        pinned: row.pinned,
      }
    }

    const portfolio = portfolioMap.get(row.refId)
    return {
      id: row.id,
      type: row.type,
      refId: row.refId,
      label: row.label,
      title: portfolio?.title ?? 'ผลงาน',
      subtitle: portfolio ? categoryLabel(portfolio.category) : '',
      imageUrl: portfolio?.coverImage ?? null,
      href: portfolio ? `/portfolio/${portfolio.id}` : '/search',
      pinned: row.pinned,
    }
  })

  return {
    banners,
    featured,
    creatorOptions,
    portfolioOptions,
  }
})
