import { eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import { z } from 'zod'
import { db } from '../../../database/client'
import { portfolios, reports, services } from '../../../database/schema'
import { requireAdmin } from '../../../utils/session'
import { readBodyOrThrow } from '../../../utils/validation'
import { logAdminAction } from '../../../utils/admin'

const bodySchema = z.object({
  action: z.enum(['hide', 'dismiss'], {
    error: 'กรุณาเลือกการดำเนินการที่ถูกต้อง',
  }),
})

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสรายงาน' })
  }

  const body = await readBodyOrThrow(event, bodySchema)

  const [report] = await db.select().from(reports).where(eq(reports.id, id)).limit(1)

  if (!report) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบรายงานนี้ในระบบ' })
  }

  if (report.status === 'resolved' || report.status === 'dismissed') {
    throw createError({ statusCode: 409, statusMessage: 'รายงานนี้ถูกดำเนินการไปแล้ว' })
  }

  const refClean = report.targetRef.replace(/^@/, '').trim()
  const code = `#RPT-${report.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`

  if (body.action === 'dismiss') {
    await db.update(reports).set({ status: 'dismissed' }).where(eq(reports.id, id))
    await logAdminAction(admin, 'ยกคำร้องรายงาน', `${code} • ${report.reason}`)
    return { id, status: 'dismissed' as const }
  }

  let detail = `${code} • ${report.reason}`

  if (report.targetType === 'portfolio' && refClean) {
    await db.update(portfolios).set({ isActive: false }).where(eq(portfolios.id, refClean))
    detail = `ซ่อนผลงาน ${refClean} • ${report.reason}`
  } else if (report.targetType === 'service' && refClean) {
    await db.update(services).set({ isActive: false }).where(eq(services.id, refClean))
    detail = `ซ่อนแพ็กเกจบริการ ${refClean} • ${report.reason}`
  }

  await db.update(reports).set({ status: 'resolved' }).where(eq(reports.id, id))
  await logAdminAction(admin, 'ดำเนินการและปิดรายงาน', detail)

  return { id, status: 'resolved' as const }
})
