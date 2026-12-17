import { randomUUID } from 'node:crypto'
import { createError, readMultipartFormData } from 'h3'
import type { UploadResponse } from '#shared/types/upload'
import { db } from '../../database/client'
import { uploads } from '../../database/schema'
import { requireUser } from '../../utils/session'

const MAX_IMAGE_BYTES = 3 * 1024 * 1024

function detectImageMime(data: Buffer): string | null {
  if (
    data.length >= 8 &&
    data[0] === 0x89 &&
    data[1] === 0x50 &&
    data[2] === 0x4e &&
    data[3] === 0x47 &&
    data[4] === 0x0d &&
    data[5] === 0x0a &&
    data[6] === 0x1a &&
    data[7] === 0x0a
  ) {
    return 'image/png'
  }

  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
    return 'image/jpeg'
  }

  if (data.length >= 6) {
    const header = data.subarray(0, 6).toString('ascii')
    if (header === 'GIF87a' || header === 'GIF89a') return 'image/gif'
  }

  if (
    data.length >= 12 &&
    data.subarray(0, 4).toString('ascii') === 'RIFF' &&
    data.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp'
  }

  return null
}

export default defineEventHandler(async (event): Promise<UploadResponse> => {
  const user = await requireUser(event)
  const form = await readMultipartFormData(event)
  const filePart = form?.find((part) => part.name === 'file' && part.filename)

  if (!filePart || !filePart.filename) {
    throw createError({ statusCode: 422, statusMessage: 'กรุณาเลือกไฟล์รูปภาพที่ต้องการอัปโหลด' })
  }

  if (filePart.data.length === 0) {
    throw createError({ statusCode: 422, statusMessage: 'ไฟล์รูปภาพที่เลือกว่างเปล่า' })
  }

  if (filePart.data.length > MAX_IMAGE_BYTES) {
    throw createError({ statusCode: 413, statusMessage: 'ไฟล์รูปภาพต้องมีขนาดไม่เกิน 3 MB' })
  }

  const mimeType = detectImageMime(filePart.data)
  if (!mimeType) {
    throw createError({
      statusCode: 415,
      statusMessage: 'รองรับเฉพาะไฟล์รูปภาพ PNG, JPG, WEBP หรือ GIF เท่านั้น',
    })
  }

  const id = randomUUID()
  const fileName = filePart.filename.replace(/[\\/]/g, '').slice(0, 160)

  await db.insert(uploads).values({
    id,
    ownerId: user.id,
    fileName,
    mimeType,
    sizeBytes: filePart.data.length,
    data: filePart.data.toString('base64'),
  })

  return {
    id,
    url: `/api/uploads/${id}`,
    mimeType,
    sizeBytes: filePart.data.length,
  }
})
