import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { createError, getRouterParam, readMultipartFormData } from 'h3'
import { db } from '../../../database/client'
import { jobRequests, messages, notifications } from '../../../database/schema'
import { requireUser } from '../../../utils/session'

const MAX_FILE_BYTES = 5 * 1024 * 1024
const MAX_BODY_LENGTH = 2000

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
  const orderId = getRouterParam(event, 'orderId')

  if (!orderId) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสคำสั่งจ้าง' })
  }

  const [order] = await db
    .select({
      id: jobRequests.id,
      code: jobRequests.code,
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
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบการสนทนานี้ในบัญชีของคุณ' })
  }

  const form = await readMultipartFormData(event)
  const bodyPart = form?.find((part) => part.name === 'body' && !part.filename)
  const filePart = form?.find((part) => part.name === 'file' && part.filename)

  const body = bodyPart?.data.toString('utf8').trim() ?? ''

  if (body.length > MAX_BODY_LENGTH) {
    throw createError({
      statusCode: 422,
      statusMessage: `ข้อความต้องไม่เกิน ${MAX_BODY_LENGTH} ตัวอักษร`,
    })
  }

  if (!body && !filePart) {
    throw createError({ statusCode: 422, statusMessage: 'กรุณาพิมพ์ข้อความหรือแนบไฟล์' })
  }

  let fileName = ''
  let mimeType = ''
  let sizeBytes = 0
  let dataUrl = ''

  if (filePart && filePart.filename) {
    if (filePart.data.length === 0) {
      throw createError({ statusCode: 422, statusMessage: 'ไฟล์ที่เลือกว่างเปล่า' })
    }

    if (filePart.data.length > MAX_FILE_BYTES) {
      throw createError({ statusCode: 413, statusMessage: 'ไฟล์ต้องมีขนาดไม่เกิน 5 MB' })
    }

    mimeType = (filePart.type ?? 'application/octet-stream').toLowerCase()

    if (!ALLOWED_TYPES.has(mimeType)) {
      throw createError({
        statusCode: 415,
        statusMessage: 'รองรับเฉพาะไฟล์รูปภาพ PDF และ ZIP เท่านั้น',
      })
    }

    fileName = filePart.filename.replace(/[\\/]/g, '').slice(0, 160)
    sizeBytes = filePart.data.length
    dataUrl = `data:${mimeType};base64,${filePart.data.toString('base64')}`
  }

  const id = randomUUID()

  await db.insert(messages).values({
    id,
    orderId,
    senderId: user.id,
    body,
    fileName,
    mimeType,
    sizeBytes,
    dataUrl,
  })

  const recipientId = order.creatorId === user.id ? order.clientId : order.creatorId

  if (recipientId) {
    await db.insert(notifications).values({
      id: randomUUID(),
      userId: recipientId,
      type: 'message',
      title: 'มีข้อความใหม่',
      body: `${(body || `ส่งไฟล์ ${fileName}`).slice(0, 80)} • ${order.code}`,
      link: `/dashboard/messages?order=${orderId}`,
    })
  }

  return { id }
})
