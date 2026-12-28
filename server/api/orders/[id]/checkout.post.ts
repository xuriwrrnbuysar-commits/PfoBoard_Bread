import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { z } from 'zod'
import type { CheckoutPayResponse, EscrowPayment } from '#shared/types/escrow'
import { db } from '../../../database/client'
import {
  escrowPayments,
  jobRequests,
  notifications,
  transactions,
} from '../../../database/schema'
import { requireUser } from '../../../utils/session'
import { readBodyOrThrow } from '../../../utils/validation'
import { buildOrderStages } from '../../../utils/order-stages'
import { calcEscrowFee, escrowCode } from '../../../utils/escrow'

const bodySchema = z.object({
  method: z.enum(['promptpay', 'card', 'bank'], {
    error: 'กรุณาเลือกช่องทางชำระเงิน',
  }),
})

export default defineEventHandler(async (event): Promise<CheckoutPayResponse> => {
  const user = await requireUser(event)
  const orderId = getRouterParam(event, 'id')

  if (!orderId) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสคำสั่งจ้าง' })
  }

  const payload = await readBodyOrThrow(event, bodySchema)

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
    })
    .from(jobRequests)
    .where(eq(jobRequests.id, orderId))
    .limit(1)

  if (!row) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบคำสั่งจ้างนี้' })
  }

  if (row.clientId !== user.id) {
    throw createError({ statusCode: 403, statusMessage: 'เฉพาะผู้ว่าจ้างเท่านั้นที่ชำระเงินได้' })
  }

  if (row.status !== 'in_progress') {
    throw createError({
      statusCode: 409,
      statusMessage: 'ชำระเงินได้เฉพาะคำสั่งจ้างที่กำลังดำเนินการอยู่',
    })
  }

  const stageNumber = row.stage
  const [existing] = await db
    .select({ id: escrowPayments.id })
    .from(escrowPayments)
    .where(and(eq(escrowPayments.orderId, orderId), eq(escrowPayments.stage, stageNumber)))
    .limit(1)

  if (existing) {
    throw createError({ statusCode: 409, statusMessage: 'คุณชำระเงินงวดนี้เรียบร้อยแล้ว' })
  }

  const priceStages = buildOrderStages(row.totalStages, row.budget, row.durationDays)
  const priceStage =
    priceStages.find((item) => item.position === stageNumber) ?? priceStages[0]!

  const amount = priceStage.amount
  const fee = calcEscrowFee(amount)
  const total = amount + fee
  const now = new Date()
  const id = randomUUID()
  const code = escrowCode()

  await db.insert(escrowPayments).values({
    id,
    code,
    orderId,
    stage: stageNumber,
    amount,
    fee,
    total,
    method: payload.method,
    status: 'held',
    paidAt: now,
  })

  await db.insert(transactions).values({
    id: randomUUID(),
    code: `TRX-${code.replace('ESC-', '')}`,
    userId: user.id,
    orderId,
    orderCode: row.code,
    label: `ชำระเงินมัดจำงวดที่ ${stageNumber} ${row.title}`,
    amount: total,
    status: 'success',
  })

  await db.insert(notifications).values({
    id: randomUUID(),
    userId: row.creatorId,
    type: 'payment',
    title: 'ผู้ว่าจ้างชำระเงินมัดจำแล้ว',
    body: `งวดที่ ${stageNumber} • ${row.code} • ฿${total.toLocaleString('th-TH')}`,
    link: `/dashboard/orders/${orderId}/workspace`,
  })

  const payment: EscrowPayment = {
    id,
    code,
    stage: stageNumber,
    amount,
    fee,
    total,
    method: payload.method,
    status: 'held',
    paidAt: now.toISOString(),
  }

  return { payment }
})
