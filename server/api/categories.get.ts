import type { CategoryListResponse } from '#shared/types/category'
import { ensureDemoData } from '../database/seed'
import { listPublicCategories } from '../utils/categories'

export default defineEventHandler(async (): Promise<CategoryListResponse> => {
  await ensureDemoData()

  return {
    categories: await listPublicCategories(),
  }
})
