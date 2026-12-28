import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { createError, getRouterParam, readMultipartFormData } from 'h3'
import { db } from '../../../../database/client'
import {
  jobRequests,
  notifications,
  orderStageFiles,
} from '../../../../database/schema'
import { requireUser } from '../../../../utils/session'

const MAX_FILE_BYTES = 5 * 1024 * 1024

const ALLOWED_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
])

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const orderId = getRouterParam(event, 'id')

  if (!orderId) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสคำสั่งจ้าง' })
  }

  const [order] = await db
    .select({
      id: jobRequests.id,
      code: jobRequests.code,
      status: jobRequests.status,
      stage: jobRequests.stage,
      creatorId: jobRequests.creatorId,
      clientId: jobRequests.clientId,
    })
    .from(jobRequests)
    .where(eq(jobRequests.id, orderId))
    .limit(1)

  if (!order) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบคำสั่งจ้างนี้' })
  }

  if (order.creatorId !== user.id && order.clientId !== user.id) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบคำสั่งจ้างนี้ในบัญชีของคุณ' })
  }

  if (order.status !== 'in_progress') {
    throw createError({
      statusCode: 409,
      statusMessage: 'อัปโหลดไฟล์ได้เฉพาะโปรเจกต์ที่กำลังดำเนินการอยู่',
    })
  }

  const form = await readMultipartFormData(event)
  const filePart = form?.find((part) => part.name === 'file' && part.filename)
  const stagePart = form?.find((part) => part.name === 'stage')
  const stage = Number(stagePart?.data.toString() ?? '')

  if (!filePart || !filePart.filename) {
    throw createError({ statusCode: 422, statusMessage: 'กรุณาเลือกไฟล์ที่ต้องการอัปโหลด' })
  }

  if (!Number.isInteger(stage) || stage !== order.stage) {
    throw createError({ statusCode: 409, statusMessage: 'อัปโหลดได้เฉพาะขั้นตอนที่กำลังทำอยู่' })
  }

  if (filePart.data.length === 0) {
    throw createError({ statusCode: 422, statusMessage: 'ไฟล์ที่เลือกว่างเปล่า' })
  }

  if (filePart.data.length > MAX_FILE_BYTES) {
    throw createError({ statusCode: 413, statusMessage: 'ไฟล์ต้องมีขนาดไม่เกิน 5 MB' })
  }

  const mimeType = (filePart.type ?? 'application/octet-stream').toLowerCase()
  if (!ALLOWED_TYPES.has(mimeType)) {
    throw createError({
      statusCode: 415,
      statusMessage: 'รองรับเฉพาะไฟล์รูปภาพ PDF และ ZIP เท่านั้น',
    })
  }

  const fileName = filePart.filename.replace(/[\\/]/g, '').slice(0, 160)
  const id = randomUUID()
  const dataUrl = `data:${mimeType};base64,${filePart.data.toString('base64')}`

  await db.insert(orderStageFiles).values({
    id,
    orderId,
    stage,
    fileName,
    mimeType,
    sizeBytes: filePart.data.length,
    dataUrl,
    uploadedBy: user.id,
  })

  const recipientId = order.creatorId === user.id ? order.clientId : order.creatorId
  if (recipientId) {
    await db.insert(notifications).values({
      id: randomUUID(),
      userId: recipientId,
      type: 'file',
      title: 'มีไฟล์ใหม่ในพื้นที่ทำงาน',
      body: `${fileName} • ${order.code}`,
      link: `/dashboard/orders/${orderId}/workspace`,
    })
  }

  return { id, fileName, sizeBytes: filePart.data.length }
})
