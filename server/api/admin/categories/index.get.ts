import { asc, count, eq } from 'drizzle-orm'
import type {
  AdminCategoriesResponse,
  AdminCategoryItem,
} from '#shared/types/admin'
import { db } from '../../../database/client'
import { ensureDemoData } from '../../../database/seed'
import { categories, portfolios, tags } from '../../../database/schema'
import { requireAdmin } from '../../../utils/session'

export default defineEventHandler(async (event): Promise<AdminCategoriesResponse> => {
  await ensureDemoData()
  await requireAdmin(event)

  const [categoryRows, countRows, tagRows] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.name)),
    db
      .select({ category: portfolios.category, value: count() })
      .from(portfolios)
      .where(eq(portfolios.isActive, true))
      .groupBy(portfolios.category),
    db.select({ id: tags.id, name: tags.name }).from(tags).orderBy(asc(tags.name)),
  ])

  const countMap = new Map(countRows.map((row) => [row.category, Number(row.value)]))

  const items: AdminCategoryItem[] = categoryRows.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    active: row.active,
    portfolioCount: countMap.get(row.id) ?? 0,
  }))

  return {
    categories: items,
    tags: tagRows,
  }
})
