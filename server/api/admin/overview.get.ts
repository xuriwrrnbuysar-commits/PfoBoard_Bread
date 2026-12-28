import { and, count, desc, eq, gte, inArray, sql } from 'drizzle-orm'
import type {
  AdminMonthlyPoint,
  AdminOverviewResponse,
  AdminUserItem,
} from '#shared/types/admin'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import { jobRequests, reports, transactions, users } from '../../database/schema'
import { requireAdmin } from '../../utils/session'

const MONTH_LABELS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']

function monthStart(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1))
}

function changePercent(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0
  return Math.round(((current - previous) / previous) * 100)
}

export default defineEventHandler(async (event): Promise<AdminOverviewResponse> => {
  await ensureDemoData()
  await requireAdmin(event)

  const now = new Date()
  const currentMonthStart = monthStart(now)
  const previousMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))
  const chartStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1))

  const [[userTotal], [activeOrderTotal], [pendingReportTotal], [monthlyTx], [prevTx]] =
    await Promise.all([
      db.select({ value: count() }).from(users),
      db.select({ value: count() }).from(jobRequests).where(eq(jobRequests.status, 'in_progress')),
      db.select({ value: count() }).from(reports).where(eq(reports.status, 'pending')),
      db
        .select({ value: sql<number>`coalesce(sum(${transactions.amount}), 0)` })
        .from(transactions)
        .where(and(eq(transactions.status, 'success'), gte(transactions.createdAt, currentMonthStart))),
      db
        .select({ value: sql<number>`coalesce(sum(${transactions.amount}), 0)` })
        .from(transactions)
        .where(
          and(
            eq(transactions.status, 'success'),
            gte(transactions.createdAt, previousMonthStart),
            sql`${transactions.createdAt} < ${currentMonthStart.getTime()}`,
          ),
        ),
    ])

  const [currentUsers] = await db
    .select({ value: count() })
    .from(users)
    .where(gte(users.createdAt, currentMonthStart))
  const [previousUsers] = await db
    .select({ value: count() })
    .from(users)
    .where(
      and(
        gte(users.createdAt, previousMonthStart),
        sql`${users.createdAt} < ${currentMonthStart.getTime()}`,
      ),
    )

  const chartUsers = await db
    .select({ createdAt: users.createdAt })
    .from(users)
    .where(gte(users.createdAt, chartStart))
  const chartOrders = await db
    .select({ createdAt: jobRequests.createdAt })
    .from(jobRequests)
    .where(gte(jobRequests.createdAt, chartStart))

  const monthly: AdminMonthlyPoint[] = []
  for (let offset = 5; offset >= 0; offset -= 1) {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1))
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset + 1, 1))
    const key = `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, '0')}`
    monthly.push({
      key,
      label: MONTH_LABELS[start.getUTCMonth()]!,
      users: chartUsers.filter((row) => row.createdAt >= start && row.createdAt < end).length,
      orders: chartOrders.filter((row) => row.createdAt >= start && row.createdAt < end).length,
    })
  }

  const recentRows = await db
    .select({
      id: users.id,
      username: users.username,
      email: users.email,
      displayName: users.displayName,
      avatarUrl: users.avatarUrl,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt))
    .limit(6)

  const pendingUserReports = await db
    .select({ targetRef: reports.targetRef })
    .from(reports)
    .where(and(eq(reports.status, 'pending'), inArray(reports.targetType, ['user'])))

  const flagged = new Set(
    pendingUserReports.map((row) => row.targetRef.replace(/^@/, '').toLowerCase()),
  )

  const recentUsers: AdminUserItem[] = recentRows.map((row) => ({
    id: row.id,
    username: row.username,
    email: row.email,
    displayName: row.displayName,
    avatarUrl: row.avatarUrl,
    role: row.role,
    needsReview: flagged.has(row.username.toLowerCase()),
    joinedAt: row.createdAt.toISOString(),
  }))

  const monthlyTotal = Number(monthlyTx?.value ?? 0)
  const previousTotal = Number(prevTx?.value ?? 0)

  return {
    stats: {
      totalUsers: Number(userTotal?.value ?? 0),
      activeOrders: Number(activeOrderTotal?.value ?? 0),
      monthlyTransactionTotal: monthlyTotal,
      pendingReports: Number(pendingReportTotal?.value ?? 0),
      monthlyUserChangePercent: changePercent(
        Number(currentUsers?.value ?? 0),
        Number(previousUsers?.value ?? 0),
      ),
      monthlyTransactionChangePercent: changePercent(monthlyTotal, previousTotal),
    },
    monthly,
    recentUsers,
  }
})
