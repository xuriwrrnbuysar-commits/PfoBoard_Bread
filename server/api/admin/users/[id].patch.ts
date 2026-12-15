import { eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { z } from 'zod'
import type { AdminUserUpdateResponse } from '#shared/types/admin'
import { db } from '../../../database/client'
import { users } from '../../../database/schema'
import { requireAdmin } from '../../../utils/session'
import { readBodyOrThrow } from '../../../utils/validation'
import { logAdminAction } from '../../../utils/admin'

const bodySchema = z.object({
  role: z.enum(['creator', 'client', 'admin'], {
    error: 'กรุณาเลือกบทบาทที่ถูกต้อง',
  }),
})

const ROLE_LABELS: Record<string, string> = {
  creator: 'ครีเอเตอร์',
  client: 'ผู้ว่าจ้าง',
  admin: 'ผู้ดูแลระบบ',
}

export default defineEventHandler(async (event): Promise<AdminUserUpdateResponse> => {
  const admin = await requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสผู้ใช้งาน' })
  }

  const body = await readBodyOrThrow(event, bodySchema)

  const [target] = await db
    .select({ id: users.id, username: users.username, role: users.role })
    .from(users)
    .where(eq(users.id, id))
    .limit(1)

  if (!target) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบผู้ใช้งานนี้ในระบบ' })
  }

  if (target.id === admin.id && body.role !== 'admin') {
    throw createError({ statusCode: 409, statusMessage: 'ไม่สามารถลดบทบาทของบัญชีตัวเองได้' })
  }

  await db.update(users).set({ role: body.role }).where(eq(users.id, id))

  await logAdminAction(
    admin,
    'เปลี่ยนบทบาทผู้ใช้',
    `@${target.username} (${ROLE_LABELS[target.role] ?? target.role} → ${ROLE_LABELS[body.role] ?? body.role})`,
  )

  return {
    user: {
      id: target.id,
      username: target.username,
      role: body.role,
    },
  }
})
