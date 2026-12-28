import { and, eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { createError, getRouterParam, readBody } from 'h3'
import { z } from 'zod'
import { db } from '../../database/client'
import { jobRequests, notifications } from '../../database/schema'
import { requireUser } from '../../utils/session'

const bodySchema = z.object({
  action: z.enum(['accept', 'decline'], { error: 'กรุณาระบุการดำเนินการ' }),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสคำขอจ้างงาน' })
  }

  const parsed = bodySchema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: parsed.error.issues[0]?.message ?? 'ข้อมูลไม่ถูกต้อง',
    })
  }

  const [existing] = await db
    .select({
      id: jobRequests.id,
      code: jobRequests.code,
      status: jobRequests.status,
      clientId: jobRequests.clientId,
      clientProject: jobRequests.clientProject,
    })
    .from(jobRequests)
    .where(and(eq(jobRequests.id, id), eq(jobRequests.creatorId, user.id)))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบคำขอนี้ในบัญชีของคุณ' })
  }

  if (existing.status !== 'new') {
    throw createError({
      statusCode: 409,
      statusMessage: 'คำขอนี้ถูกดำเนินการไปแล้ว',
    })
  }

  const nextStatus = parsed.data.action === 'accept' ? 'in_progress' : 'declined'

  await db
    .update(jobRequests)
    .set({
      status: nextStatus,
      stage: parsed.data.action === 'accept' ? 1 : 0,
    })
    .where(eq(jobRequests.id, id))

  if (existing.clientId) {
    await db.insert(notifications).values({
      id: randomUUID(),
      userId: existing.clientId,
      type: 'progress',
      title:
        parsed.data.action === 'accept' ? 'ครีเอเตอร์ตอบรับงานแล้ว' : 'ครีเอเตอร์ปฏิเสธคำขอ',
      body: `${existing.clientProject} • ${existing.code}`,
      link: `/dashboard/orders/${id}`,
    })
  }

  return { id, status: nextStatus }
})
