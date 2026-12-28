import { eq } from 'drizzle-orm'
import { createError, getRouterParam, setResponseHeader, setResponseStatus } from 'h3'
import { db } from '../../database/client'
import { uploads } from '../../database/schema'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')

  if (!id || !UUID_RE.test(id)) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบไฟล์รูปภาพนี้' })
  }

  const [row] = await db
    .select({ mimeType: uploads.mimeType, data: uploads.data })
    .from(uploads)
    .where(eq(uploads.id, id))
    .limit(1)

  if (!row) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบไฟล์รูปภาพนี้' })
  }

  const buffer = Buffer.from(row.data, 'base64')

  setResponseStatus(event, 200)
  setResponseHeader(event, 'Content-Type', row.mimeType)
  setResponseHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
  setResponseHeader(event, 'X-Content-Type-Options', 'nosniff')

  return buffer
})
