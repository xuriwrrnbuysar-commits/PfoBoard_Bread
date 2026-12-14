import { eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import type { OrderDetail, OrderDetailResponse, OrderStage } from '#shared/types/order'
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

const STAGE_TEMPLATES = [
  {
    title: 'วางโครงสร้างและร่างงาน',
    detail: 'ส่งมอบมู้ดบอร์ด โทนสี และแบบร่างเบื้องต้น (ไฟล์ PDF)',
  },
  {
    title: 'พัฒนางานหลัก',
    detail: 'ปรับแก้รายละเอียดตามบรีฟ พร้อมภาพจำลองการใช้งาน',
  },
  {
    title: 'ส่งมอบไฟล์ต้นฉบับ',
    detail: 'ไฟล์ความละเอียดสูงพร้อมคู่มือการใช้งาน',
  },
]

/** แบ่งงบประมาณและระยะเวลาเป็นงวดงานตามจำนวนงวดของคำสั่งจ้าง */
function buildStages(
  totalStages: number,
  budget: number,
  durationDays: number,
): OrderStage[] {
  const count = Math.max(1, totalStages)
  const ratio = count === 3 ? [0.34, 0.39, 0.27] : Array.from({ length: count }, () => 1 / count)
  const durationRatio =
    count === 3 ? [0.4, 0.4, 0.2] : Array.from({ length: count }, () => 1 / count)

  const stages: OrderStage[] = []
  let allocatedAmount = 0
  let allocatedDays = 0

  for (let index = 0; index < count; index += 1) {
    const template = STAGE_TEMPLATES[index]
    const isLast = index === count - 1
    const amount = isLast
      ? Math.max(0, budget - allocatedAmount)
      : Math.round(budget * (ratio[index] ?? 0))
    const days = isLast
      ? Math.max(1, durationDays - allocatedDays)
      : Math.max(1, Math.round(durationDays * (durationRatio[index] ?? 0)))

    allocatedAmount += amount
    allocatedDays += days

    stages.push({
      position: index + 1,
      title: template ? `งวดที่ ${index + 1}: ${template.title}` : `งวดที่ ${index + 1}`,
      detail: template?.detail ?? 'ส่งมอบงานตามขอบเขตที่ตกลงร่วมกัน',
      durationDays: days,
      amount,
    })
  }

  return stages
}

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
    stages: buildStages(row.totalStages, row.budget, row.durationDays),
  }

  return { order }
})
