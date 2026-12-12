import { and, eq, asc } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import type { ServiceDetail, ServiceDetailResponse } from '#shared/types/service'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import {
  creatorProfiles,
  portfolios,
  servicePackages,
  serviceReviews,
  services,
  users,
} from '../../database/schema'

function parseStringArray(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

export default defineEventHandler(async (event): Promise<ServiceDetailResponse> => {
  await ensureDemoData()

  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสบริการ' })
  }

  const [row] = await db
    .select({
      id: services.id,
      title: services.title,
      category: services.category,
      description: services.description,
      coverImage: services.coverImage,
      images: services.images,
      rating: services.rating,
      reviewCount: services.reviewCount,
      status: services.status,
      tags: portfolios.tags,
      creatorId: users.id,
      creatorUsername: users.username,
      creatorName: users.displayName,
      creatorAvatarUrl: users.avatarUrl,
      creatorBio: users.bio,
      creatorSpecialties: creatorProfiles.specialties,
      creatorRating: creatorProfiles.rating,
      creatorCompletedJobs: creatorProfiles.completedJobs,
      creatorResponseTime: creatorProfiles.responseTime,
      creatorAvailable: creatorProfiles.available,
    })
    .from(services)
    .innerJoin(users, eq(services.creatorId, users.id))
    .leftJoin(portfolios, eq(services.portfolioId, portfolios.id))
    .leftJoin(creatorProfiles, eq(creatorProfiles.userId, users.id))
    .where(and(eq(services.id, id), eq(services.isActive, true)))
    .limit(1)

  if (!row) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบบริการนี้ หรือถูกลบไปแล้ว' })
  }

  const packageRows = await db
    .select()
    .from(servicePackages)
    .where(eq(servicePackages.serviceId, id))
    .orderBy(asc(servicePackages.sortOrder))

  const reviewRows = await db
    .select()
    .from(serviceReviews)
    .where(eq(serviceReviews.serviceId, id))
    .orderBy(asc(serviceReviews.createdAt))

  const service: ServiceDetail = {
    id: row.id,
    title: row.title,
    category: row.category,
    tags: row.tags ?? '',
    description: row.description,
    coverImage: row.coverImage,
    images: parseStringArray(row.images),
    status: row.status,
    rating: row.rating,
    reviewCount: row.reviewCount,
    creator: {
      id: row.creatorId,
      username: row.creatorUsername,
      name: row.creatorName,
      avatarUrl: row.creatorAvatarUrl,
      bio: row.creatorBio,
      specialties: row.creatorSpecialties ?? 'ครีเอเตอร์ PfoBoard',
      rating: row.creatorRating ?? 0,
      completedJobs: row.creatorCompletedJobs ?? 0,
      responseTime: row.creatorResponseTime ?? 'ตอบกลับใน 1 ชม.',
      available: row.creatorAvailable ?? true,
    },
    packages: packageRows.map((item) => ({
      id: item.id,
      name: item.name,
      price: item.price,
      description: item.description,
      deliverables: parseStringArray(item.deliverables),
      revisions: item.revisions,
      deliveryDays: item.deliveryDays,
      recommended: item.recommended,
    })),
    reviews: reviewRows.map((item) => ({
      id: item.id,
      author: item.author,
      project: item.project,
      rating: item.rating,
      text: item.text,
    })),
  }

  return { service }
})
