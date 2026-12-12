import { and, asc, desc, eq } from 'drizzle-orm'
import { createError } from 'h3'
import type { ManagedWorkspace } from '#shared/types/manage'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import { portfolios, servicePackages, services } from '../../database/schema'
import { requireUser } from '../../utils/session'

export default defineEventHandler(async (event): Promise<ManagedWorkspace> => {
  await ensureDemoData()

  const user = await requireUser(event)

  if (user.role !== 'creator') {
    throw createError({
      statusCode: 403,
      statusMessage: 'หน้าจัดการผลงานใช้ได้เฉพาะบัญชีครีเอเตอร์',
    })
  }

  const portfolioRows = await db
    .select()
    .from(portfolios)
    .where(eq(portfolios.creatorId, user.id))
    .orderBy(desc(portfolios.publishedAt))

  const serviceRows = await db
    .select()
    .from(services)
    .where(eq(services.creatorId, user.id))
    .orderBy(desc(services.createdAt))

  const packageRows = serviceRows.length
    ? await db
        .select()
        .from(servicePackages)
        .orderBy(asc(servicePackages.sortOrder))
    : []

  const packagesByService = new Map<string, typeof packageRows>()
  for (const item of packageRows) {
    const list = packagesByService.get(item.serviceId) ?? []
    list.push(item)
    packagesByService.set(item.serviceId, list)
  }

  const managedPortfolios = portfolioRows.map((row) => ({
    id: row.id,
    title: row.title,
    category: row.category,
    coverImage: row.coverImage,
    views: row.views,
    likes: row.likes,
    status: row.status,
    isActive: row.isActive,
    packageCount: packagesByService.get(row.id)?.length ?? 0,
  }))

  const managedServices = serviceRows.map((row) => {
    const packages = packagesByService.get(row.id) ?? []
    return {
      id: row.id,
      title: row.title,
      category: row.category,
      coverImage: row.coverImage,
      startingPrice: packages.length
        ? Math.min(...packages.map((item) => item.price))
        : 0,
      isActive: row.isActive,
      packages: packages.map((item) => ({
        name: item.name,
        price: item.price,
        recommended: item.recommended,
      })),
    }
  })

  return {
    portfolios: managedPortfolios,
    services: managedServices,
    stats: {
      publishedPortfolios: managedPortfolios.filter((item) => item.isActive).length,
      activeServices: managedServices.filter((item) => item.isActive).length,
      totalViews: managedPortfolios.reduce((sum, item) => sum + item.views, 0),
      totalLikes: managedPortfolios.reduce((sum, item) => sum + item.likes, 0),
    },
  }
})
