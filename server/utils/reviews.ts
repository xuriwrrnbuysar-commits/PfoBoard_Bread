import { eq } from 'drizzle-orm'
import { db } from '../database/client'
import { jobRequests, orderReviews, serviceReviews, services } from '../database/schema'

export function roundRating(value: number): number {
  return Math.round(value * 10) / 10
}

export function averageRating(ratings: number[]): number {
  if (!ratings.length) return 0
  return roundRating(ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length)
}

export function parseReviewTags(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      : []
  } catch {
    return []
  }
}

/** Use the reviewer's comment, or fall back to selected praise tags when the comment is empty. */
export function formatOrderReviewText(comment: string, tagsValue: string): string {
  const trimmed = comment.trim()
  if (trimmed) return trimmed

  const tags = parseReviewTags(tagsValue)
  if (tags.length) return `จุดเด่นที่ประทับใจ: ${tags.join(' • ')}`

  return 'ผู้ว่าจ้างให้คะแนนงานนี้โดยไม่ระบุความคิดเห็น'
}

/** Average stored seeded reviews together with real reviews submitted from completed orders. */
export async function calculateCreatorRating(
  creatorId: string,
): Promise<{ rating: number; reviewCount: number }> {
  const [seeded, real] = await Promise.all([
    db
      .select({ rating: serviceReviews.rating })
      .from(serviceReviews)
      .innerJoin(services, eq(services.id, serviceReviews.serviceId))
      .where(eq(services.creatorId, creatorId)),
    db
      .select({ rating: orderReviews.rating })
      .from(orderReviews)
      .where(eq(orderReviews.creatorId, creatorId)),
  ])

  const ratings = [...seeded, ...real].map((item) => item.rating)
  return { rating: averageRating(ratings), reviewCount: ratings.length }
}

/** Average stored seeded reviews together with real reviews on completed orders for this service. */
export async function calculateServiceRating(
  serviceId: string,
): Promise<{ rating: number; reviewCount: number }> {
  const [seeded, real] = await Promise.all([
    db
      .select({ rating: serviceReviews.rating })
      .from(serviceReviews)
      .where(eq(serviceReviews.serviceId, serviceId)),
    db
      .select({ rating: orderReviews.rating })
      .from(orderReviews)
      .innerJoin(jobRequests, eq(jobRequests.id, orderReviews.orderId))
      .where(eq(jobRequests.serviceId, serviceId)),
  ])

  const ratings = [...seeded, ...real].map((item) => item.rating)
  return { rating: averageRating(ratings), reviewCount: ratings.length }
}
