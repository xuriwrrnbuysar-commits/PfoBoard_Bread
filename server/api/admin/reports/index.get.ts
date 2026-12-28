import { desc, eq } from 'drizzle-orm'
import type {
  AdminAuditLogItem,
  AdminReportItem,
  AdminReportsResponse,
} from '#shared/types/admin'
import { db } from '../../../database/client'
import { ensureDemoData } from '../../../database/seed'
import { auditLogs, portfolios, reports, services, users } from '../../../database/schema'
import { requireAdmin } from '../../../utils/session'

export default defineEventHandler(async (event): Promise<AdminReportsResponse> => {
  await ensureDemoData()
  await requireAdmin(event)

  const [reportRows, logRows, portfolioRows, serviceRows, userRows] = await Promise.all([
    db
      .select({
        id: reports.id,
        reporterId: reports.reporterId,
        targetType: reports.targetType,
        targetRef: reports.targetRef,
        reason: reports.reason,
        detail: reports.detail,
        status: reports.status,
        createdAt: reports.createdAt,
      })
      .from(reports)
      .orderBy(desc(reports.createdAt)),
    db
      .select({
        id: auditLogs.id,
        adminName: auditLogs.adminName,
        adminUsername: users.username,
        action: auditLogs.action,
        detail: auditLogs.detail,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.adminId, users.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(50),
    db.select({ id: portfolios.id, title: portfolios.title, isActive: portfolios.isActive }).from(portfolios),
    db.select({ id: services.id, title: services.title, isActive: services.isActive }).from(services),
    db
      .select({ id: users.id, username: users.username, displayName: users.displayName })
      .from(users),
  ])

  const portfolioMap = new Map(portfolioRows.map((row) => [row.id, row]))
  const serviceMap = new Map(serviceRows.map((row) => [row.id, row]))
  const userMap = new Map(userRows.map((row) => [row.username.toLowerCase(), row]))
  const reporterMap = new Map(userRows.map((row) => [row.id, row]))

  const reportList: AdminReportItem[] = reportRows.map((row) => {
    const refClean = row.targetRef.replace(/^@/, '').trim()
    let targetLabel = refClean || 'ไม่ระบุเป้าหมาย'
    let canHideTarget = false

    if (row.targetType === 'portfolio') {
      const target = portfolioMap.get(refClean)
      targetLabel = target ? target.title : refClean || 'ไม่ระบุผลงาน'
      canHideTarget = Boolean(target?.isActive)
    } else if (row.targetType === 'service') {
      const target = serviceMap.get(refClean)
      targetLabel = target ? target.title : refClean || 'ไม่ระบุแพ็กเกจ'
    } else if (row.targetType === 'user') {
      const target = userMap.get(refClean.toLowerCase())
      targetLabel = target ? `${target.displayName} (@${target.username})` : `@${refClean}`
    } else if (row.targetType === 'message') {
      targetLabel = `ข้อความ #${refClean || '-'}`
    }

    return {
      id: row.id,
      code: `RPT-${row.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`,
      reporterName: reporterMap.get(row.reporterId)?.displayName ?? 'ผู้ใช้งาน',
      reporterUsername: reporterMap.get(row.reporterId)?.username ?? '',
      targetType: row.targetType,
      targetRef: row.targetRef,
      targetLabel,
      reason: row.reason,
      detail: row.detail,
      status: row.status,
      canHideTarget,
      createdAt: row.createdAt.toISOString(),
    }
  })

  const logs: AdminAuditLogItem[] = logRows.map((row) => ({
    id: row.id,
    adminName: row.adminName || 'ผู้ดูแลระบบ',
    adminUsername: row.adminUsername ?? '',
    action: row.action,
    detail: row.detail,
    createdAt: row.createdAt.toISOString(),
  }))

  return { reports: reportList, logs }
})
