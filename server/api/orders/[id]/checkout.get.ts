import { and, eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import type {
  CheckoutResponse,
  EscrowPayment,
  PaymentMethod,
} from '#shared/types/escrow'
import { db } from '../../../database/client'
import { ensureDemoData } from '../../../database/seed'
import { escrowPayments, jobRequests, services, users } from '../../../database/schema'
import { requireUser } from '../../../utils/session'
import { buildOrderStages, stageDetail, stageTitle } from '../../../utils/order-stages'
import { calcEscrowFee } from '../../../utils/escrow'

export default defineEventHandler(async (event): Promise<CheckoutResponse> => {
  await ensureDemoData()

  const user = await requireUser(event)
  const orderId = getRouterParam(event, 'id')

  if (!orderId) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสคำสั่งจ้าง' })
  }

  const [row] = await db
    .select({
      id: jobRequests.id,
      code: jobRequests.code,
      title: jobRequests.title,
      status: jobRequests.status,
      stage: jobRequests.stage,
      totalStages: jobRequests.totalStages,
      budget: jobRequests.budget,
      durationDays: jobRequests.durationDays,
      creatorId: jobRequests.creatorId,
      clientId: jobRequests.clientId,
      creatorName: users.displayName,
      creatorUsername: users.username,
      creatorAvatarUrl: users.avatarUrl,
      serviceCover: services.coverImage,
    })
    .from(jobRequests)
    .innerJoin(users, eq(jobRequests.creatorId, users.id))
    .leftJoin(services, eq(jobRequests.serviceId, services.id))
    .where(eq(jobRequests.id, orderId))
    .limit(1)

  if (!row) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบคำสั่งจ้างนี้' })
  }

  if (row.creatorId !== user.id && row.clientId !== user.id) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบคำสั่งจ้างนี้ในบัญชีของคุณ' })
  }

  const priceStages = buildOrderStages(row.totalStages, row.budget, row.durationDays)
  const stageNumber = Math.min(Math.max(1, row.stage || 1), Math.max(1, row.totalStages))
  const priceStage = priceStages.find((item) => item.position === stageNumber) ?? priceStages[0]!

  const [paymentRow] = await db
    .select()
    .from(escrowPayments)
    .where(and(eq(escrowPayments.orderId, orderId), eq(escrowPayments.stage, stageNumber)))
    .limit(1)

  const payment: EscrowPayment | null = paymentRow
    ? {
        id: paymentRow.id,
        code: paymentRow.code,
        stage: paymentRow.stage,
        amount: paymentRow.amount,
        fee: paymentRow.fee,
        total: paymentRow.total,
        method: paymentRow.method as PaymentMethod,
        status: paymentRow.status,
        paidAt: paymentRow.paidAt ? paymentRow.paidAt.toISOString() : null,
      }
    : null

  return {
    order: {
      id: row.id,
      code: row.code,
      title: row.title,
      status: row.status,
      stage: row.stage,
      totalStages: row.totalStages,
      viewerRole: row.creatorId === user.id ? 'creator' : 'client',
      creatorName: row.creatorName,
      creatorUsername: row.creatorUsername,
      creatorAvatarUrl: row.creatorAvatarUrl,
      coverImage: row.serviceCover ?? '',
    },
    stage: {
      number: stageNumber,
      title: stageTitle(stageNumber),
      detail: stageDetail(stageNumber),
      durationDays: priceStage.durationDays,
      amount: priceStage.amount,
      fee: calcEscrowFee(priceStage.amount),
      total: priceStage.amount + calcEscrowFee(priceStage.amount),
    },
    payment,
  }
})
