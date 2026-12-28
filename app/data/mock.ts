import { mockCategories } from '#shared/mock'

export * from '#shared/mock'
export { mockCategories as categories }

/** หมวดหมู่บริการทั้งหมด ยกเว้นตัวเลือก “ทั้งหมด” */
export const serviceCategories = mockCategories.filter((category) => category.id !== 'all')
