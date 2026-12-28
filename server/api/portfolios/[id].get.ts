import { and, eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import type {
  PortfolioDetail,
  PortfolioDetailResponse,
  PortfolioProcessStep,
} from '#shared/types/portfolio'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import { creatorProfiles, portfolios, users } from '../../database/schema'

function parseStringArray(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

function parseProcessSteps(value: string): PortfolioProcessStep[] {
  try {
    const parsed: unknown = JSON.parse(value)
    if (!Array.isArray(parsed)) return []

    return parsed.flatMap((item) => {
      if (typeof item !== 'object' || item === null) return []
      const step = item as Record<string, unknown>
      if (typeof step.title !== 'string' || typeof step.detail !== 'string') return []
      return [{ title: step.title, detail: step.detail }]
    })
  } catch {
    return []
  }
}

export default defineEventHandler(async (event): Promise<PortfolioDetailResponse> => {
  await ensureDemoData()

  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสผลงาน' })
  }

  const [row] = await db
    .select({
      id: portfolios.id,
      title: portfolios.title,
      category: portfolios.category,
      tags: portfolios.tags,
      description: portfolios.description,
      coverImage: portfolios.coverImage,
      images: portfolios.images,
      tools: portfolios.tools,
      processSteps: portfolios.processSteps,
      startingPrice: portfolios.startingPrice,
      likes: portfolios.likes,
      views: portfolios.views,
      status: portfolios.status,
      publishedAt: portfolios.publishedAt,
      creatorId: users.id,
      creatorUsername: users.username,
      creatorName: users.displayName,
      creatorAvatarUrl: users.avatarUrl,
      creatorBio: users.bio,
      creatorSpecialties: creatorProfiles.specialties,
      creatorRating: creatorProfiles.rating,
      creatorCompletedJobs: creatorProfiles.completedJobs,
      creatorResponseTime: creatorProfiles.responseTime,
      creatorStartingPrice: creatorProfiles.startingPrice,
      creatorAvailable: creatorProfiles.available,
    })
    .from(portfolios)
    .innerJoin(users, eq(portfolios.creatorId, users.id))
    .leftJoin(creatorProfiles, eq(creatorProfiles.userId, users.id))
    .where(and(eq(portfolios.id, id), eq(portfolios.isActive, true)))
    .limit(1)

  if (!row) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบผลงานนี้ หรือถูกลบไปแล้ว' })
  }

  const portfolio: PortfolioDetail = {
    id: row.id,
    title: row.title,
    category: row.category,
    tags: row.tags,
    description: row.description,
    coverImage: row.coverImage,
    images: parseStringArray(row.images),
    tools: parseStringArray(row.tools),
    processSteps: parseProcessSteps(row.processSteps),
    startingPrice: row.startingPrice,
    likes: row.likes,
    views: row.views,
    status: row.status,
    publishedAt: row.publishedAt.toISOString(),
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
      startingPrice: row.creatorStartingPrice ?? row.startingPrice,
      available: row.creatorAvailable ?? true,
    },
  }

  return { portfolio }
})
