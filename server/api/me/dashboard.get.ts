import { asc, desc, eq } from 'drizzle-orm'
import type { DashboardResponse } from '#shared/types/dashboard'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import { jobRequests, portfolios } from '../../database/schema'
import { requireUser } from '../../utils/session'

export default defineEventHandler(async (event): Promise<DashboardResponse> => {
  await ensureDemoData()

  const user = await requireUser(event)

  if (user.role !== 'creator') {
    const requestRows = await db
      .select()
      .from(jobRequests)
      .where(eq(jobRequests.clientId, user.id))
      .orderBy(desc(jobRequests.createdAt))

    const activeRows = requestRows.filter(
      (item) => item.status === 'in_progress' || item.status === 'accepted',
    )

    return {
      summary: {
        newRequests: requestRows.filter((item) => item.status === 'new').length,
        inProgress: activeRows.length,
        publishedPortfolios: 0,
        portfolioViews: 0,
        completedJobs: requestRows.filter((item) => item.status === 'completed').length,
        totalBudget: requestRows.reduce((sum, item) => sum + item.budget, 0),
      },
      requests: requestRows.map((row) => ({
        id: row.id,
        code: row.code,
        serviceId: row.serviceId,
        clientName: row.clientName,
        clientProject: row.clientProject,
        title: row.title,
        budget: row.budget,
        durationDays: row.durationDays,
        status: row.status,
        stage: row.stage,
        totalStages: row.totalStages,
        createdAt: row.createdAt.toISOString(),
      })),
    }
  }

  const requestRows = await db
    .select()
    .from(jobRequests)
    .where(eq(jobRequests.creatorId, user.id))
    .orderBy(asc(jobRequests.createdAt))

  const portfolioRows = await db
    .select({
      isActive: portfolios.isActive,
      views: portfolios.views,
    })
    .from(portfolios)
    .where(eq(portfolios.creatorId, user.id))

  const published = portfolioRows.filter((item) => item.isActive)

  return {
    summary: {
      newRequests: requestRows.filter((item) => item.status === 'new').length,
      inProgress: requestRows.filter((item) => item.status === 'in_progress').length,
      publishedPortfolios: published.length,
      portfolioViews: portfolioRows.reduce((sum, item) => sum + item.views, 0),
      completedJobs: requestRows.filter((item) => item.status === 'completed').length,
      totalBudget: requestRows.reduce((sum, item) => sum + item.budget, 0),
    },
    requests: requestRows.map((row) => ({
      id: row.id,
      code: row.code,
      serviceId: row.serviceId,
      clientName: row.clientName,
      clientProject: row.clientProject,
      title: row.title,
      budget: row.budget,
      durationDays: row.durationDays,
      status: row.status,
      stage: row.stage,
      totalStages: row.totalStages,
      createdAt: row.createdAt.toISOString(),
    })),
  }
})
