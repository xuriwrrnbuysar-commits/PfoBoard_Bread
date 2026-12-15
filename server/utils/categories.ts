import { asc, eq } from 'drizzle-orm'
import { mockCategories } from '#shared/mock'
import type { CategoryOption } from '#shared/types/category'
import { db } from '../database/client'
import { categories } from '../database/schema'

const DEFAULT_CATEGORY_IMAGE = '/images/hero-studio.svg'

/** รายการหมวดหมู่ที่เปิดใช้งานอยู่ เรียงตามลำดับจากหน้าผู้ดูแลระบบ */
export async function listPublicCategories(): Promise<CategoryOption[]> {
  const rows = await db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .where(eq(categories.active, true))
    .orderBy(asc(categories.sortOrder), asc(categories.name))

  const fallbackImage =
    mockCategories.find((item) => item.id !== 'all')?.image ?? DEFAULT_CATEGORY_IMAGE
  const presetById = new Map(mockCategories.map((item) => [item.id, item]))
  const allCategory = presetById.get('all')!

  return [
    {
      id: 'all',
      label: allCategory.label,
      icon: allCategory.icon,
      image: allCategory.image,
    },
    ...rows.map((row) => {
      const preset = presetById.get(row.id)
      return {
        id: row.id,
        label: row.name,
        icon: preset?.icon ?? 'category',
        image: preset?.image ?? fallbackImage,
      }
    }),
  ]
}
