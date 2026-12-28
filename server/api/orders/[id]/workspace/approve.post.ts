import { randomUUID } from 'node:crypto'
import { and, eq, sql } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { z } from 'zod'
import { db } from '../../../../database/client'
import {
  creatorProfiles,
  escrowPayments,
  jobRequests,
  notifications,
  transactions,
} from '../../../../database/schema'
import { requireUser } from '../../../../utils/session'
import { readBodyOrThrow } from '../../../../utils/validation'

const bodySchema = z.object({
  stage: z.coerce.number().int().min(1, 'ไม่พบขั้นตอนที่ต้องการยืนยัน'),
})

function transactionCode(): string {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `TRX-${stamp}-${Math.floor(Math.random() * 9000 + 1000)}`
}

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const orderId = getRouterParam(event, 'id')

  if (!orderId) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสคำสั่งจ้าง' })
  }

  const payload = await readBodyOrThrow(event, bodySchema)

  const [order] = await db
    .select({
      id: jobRequests.id,
      code: jobRequests.code,
      title: jobRequests.title,
      status: jobRequests.status,
      stage: jobRequests.stage,
      totalStages: jobRequests.totalStages,
      budget: jobRequests.budget,
      creatorId: jobRequests.creatorId,
      clientId: jobRequests.clientId,
    })
    .from(jobRequests)
    .where(eq(jobRequests.id, orderId))
    .limit(1)

  if (!order) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบคำสั่งจ้างนี้' })
  }

  if (order.clientId !== user.id) {
    throw createError({ statusCode: 403, statusMessage: 'เฉพาะผู้ว่าจ้างเท่านั้นที่ยืนยันรับงานได้' })
  }

  if (order.status !== 'in_progress') {
    throw createError({ statusCode: 409, statusMessage: 'คำสั่งจ้างนี้ไม่ได้อยู่ในระหว่างดำเนินการ' })
  }

  if (payload.stage !== order.stage) {
    throw createError({ statusCode: 409, statusMessage: 'ขั้นตอนนี้ถูกอัปเดตไปแล้ว' })
  }

  const isFinal = order.stage >= order.totalStages
  const nextStage = isFinal ? order.totalStages : order.stage + 1

  await db
    .update(jobRequests)
    .set({
      stage: nextStage,
      status: isFinal ? 'completed' : 'in_progress',
    })
    .where(eq(jobRequests.id, orderId))

  const [escrow] = await db
    .select()
    .from(escrowPayments)
    .where(and(eq(escrowPayments.orderId, orderId), eq(escrowPayments.stage, payload.stage)))
    .limit(1)

  if (escrow && escrow.status === 'held') {
    await db
      .update(escrowPayments)
      .set({ status: 'released' })
      .where(eq(escrowPayments.id, escrow.id))

    await db.insert(transactions).values({
      id: randomUUID(),
      code: `TRX-${escrow.code.replace('ESC-', '')}`,
      userId: order.creatorId,
      orderId,
      orderCode: order.code,
      label: `รับเงินค่างวดที่ ${payload.stage} ${order.title}`,
      amount: escrow.amount,
      status: 'success',
    })
  }

  if (isFinal) {
    await db
      .update(creatorProfiles)
      .set({ completedJobs: sql`${creatorProfiles.completedJobs} + 1` })
      .where(eq(creatorProfiles.userId, order.creatorId))

    await db.insert(transactions).values({
      id: randomUUID(),
      code: transactionCode(),
      userId: user.id,
      orderId,
      orderCode: order.code,
      label: `ชำระค่างาน ${order.title}`,
      amount: order.budget,
      status: 'success',
    })
  }

  await db.insert(notifications).values({
    id: randomUUID(),
    userId: order.creatorId,
    type: 'progress',
    title: isFinal ? 'ผู้ว่าจ้างยืนยันรับงานแล้ว' : 'ผู้ว่าจ้างอนุมัติขั้นตอนแล้ว',
    body: isFinal
      ? `${order.code} • งานเสร็จสมบูรณ์`
      : `${order.code} • เริ่มขั้นตอนที่ ${nextStage}`,
    link: `/dashboard/orders/${orderId}/workspace`,
  })

  return {
    stage: nextStage,
    status: isFinal ? 'completed' : 'in_progress',
    completed: isFinal,
  }
})
