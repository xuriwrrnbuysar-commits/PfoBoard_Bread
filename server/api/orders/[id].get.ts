import { eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import type { OrderDetail, OrderDetailResponse } from '#shared/types/order'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import {
  creatorProfiles,
  jobRequests,
  orderReviews,
  servicePackages,
  services,
  users,
} from '../../database/schema'
import { requireUser } from '../../utils/session'
import { buildOrderStages } from '../../utils/order-stages'

export default defineEventHandler(async (event): Promise<OrderDetailResponse> => {
  await ensureDemoData()

  const user = await requireUser(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสคำสั่งจ้าง' })
  }

  const [row] = await db
    .select({
      id: jobRequests.id,
      code: jobRequests.code,
      title: jobRequests.title,
      brief: jobRequests.brief,
      usageNote: jobRequests.usageNote,
      clientName: jobRequests.clientName,
      clientProject: jobRequests.clientProject,
      budget: jobRequests.budget,
      durationDays: jobRequests.durationDays,
      status: jobRequests.status,
      stage: jobRequests.stage,
      totalStages: jobRequests.totalStages,
      createdAt: jobRequests.createdAt,
      creatorId: jobRequests.creatorId,
      clientId: jobRequests.clientId,
      serviceId: services.id,
      serviceTitle: services.title,
      serviceCover: services.coverImage,
      serviceCategory: services.category,
      packageName: servicePackages.name,
      packagePrice: servicePackages.price,
      packageRevisions: servicePackages.revisions,
      packageDeliveryDays: servicePackages.deliveryDays,
      creatorUsername: users.username,
      creatorName: users.displayName,
      creatorAvatarUrl: users.avatarUrl,
      creatorSpecialties: creatorProfiles.specialties,
      creatorRating: creatorProfiles.rating,
      creatorCompletedJobs: creatorProfiles.completedJobs,
      creatorResponseTime: creatorProfiles.responseTime,
    })
    .from(jobRequests)
    .innerJoin(users, eq(jobRequests.creatorId, users.id))
    .leftJoin(creatorProfiles, eq(creatorProfiles.userId, users.id))
    .leftJoin(services, eq(jobRequests.serviceId, services.id))
    .leftJoin(servicePackages, eq(jobRequests.packageId, servicePackages.id))
    .where(eq(jobRequests.id, id))
    .limit(1)

  if (!row) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบคำสั่งจ้างนี้' })
  }

  const isCreator = row.creatorId === user.id
  const isClient = row.clientId === user.id

  if (!isCreator && !isClient) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบคำสั่งจ้างนี้ในบัญชีของคุณ' })
  }

  const [review] = await db
    .select({ id: orderReviews.id })
    .from(orderReviews)
    .where(eq(orderReviews.orderId, id))
    .limit(1)

  const order: OrderDetail = {
    id: row.id,
    code: row.code,
    title: row.title,
    brief: row.brief,
    usageNote: row.usageNote,
    clientName: row.clientName,
    clientProject: row.clientProject,
    budget: row.budget,
    durationDays: row.durationDays,
    status: row.status,
    stage: row.stage,
    totalStages: row.totalStages,
    createdAt: row.createdAt.toISOString(),
    viewerRole: isCreator ? 'creator' : 'client',
    reviewed: Boolean(review),
    service: row.serviceId
      ? {
          id: row.serviceId,
          title: row.serviceTitle ?? row.title,
          coverImage: row.serviceCover ?? '',
          category: row.serviceCategory ?? '',
        }
      : null,
    package: row.packageName
      ? {
          name: row.packageName,
          price: row.packagePrice ?? row.budget,
          revisions: row.packageRevisions ?? 1,
          deliveryDays: row.packageDeliveryDays ?? row.durationDays,
        }
      : null,
    creator: {
      username: row.creatorUsername,
      name: row.creatorName,
      avatarUrl: row.creatorAvatarUrl,
      specialties: row.creatorSpecialties ?? 'ครีเอเตอร์ PfoBoard',
      rating: row.creatorRating ?? 0,
      completedJobs: row.creatorCompletedJobs ?? 0,
      responseTime: row.creatorResponseTime ?? 'ตอบกลับใน 1 ชม.',
    },
    stages: buildOrderStages(row.totalStages, row.budget, row.durationDays),
  }

  return { order }
})
