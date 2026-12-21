import { describe, expect, it } from 'vitest'
import { buildServicePackages } from '../server/utils/service-packages'

describe('buildServicePackages', () => {
  it('builds three ordered package tiers with rounded prices', () => {
    const packages = buildServicePackages(5000, 'branding')

    expect(packages.map((plan) => plan.key)).toEqual(['basic', 'standard', 'premium'])
    expect(packages.map((plan) => plan.sortOrder)).toEqual([0, 1, 2])
    expect(packages.map((plan) => plan.price)).toEqual([5000, 9000, 15000])
    expect(packages.map((plan) => plan.recommended)).toEqual([false, true, false])
    expect(packages.map((plan) => plan.deliveryDays)).toEqual([5, 10, 14])
    expect(packages.map((plan) => plan.revisions)).toEqual([2, 3, 5])
  })

  it('includes category-specific deliverables and revision counts', () => {
    const [basic] = buildServicePackages(3500, 'packaging')

    expect(basic?.deliverables).toContain('แบบบรรจุภัณฑ์')
    expect(basic?.deliverables).toContain('ไฟล์พร้อมพิมพ์')
    expect(basic?.deliverables).toContain('แก้ไขได้ 2 ครั้ง')
    expect(basic?.description).toContain('ส่งมอบ 5 วัน')
  })

  it('falls back to generic deliverables for unknown categories', () => {
    const [basic] = buildServicePackages(2000, 'unknown-category')

    expect(basic?.deliverables).toContain('ไฟล์พร้อมใช้งาน')
    expect(basic?.description).toContain('บริการสร้างสรรค์')
  })

  it('never charges less than the base price and rounds up to whole hundreds', () => {
    const packages = buildServicePackages(1234, 'uiux')

    expect(packages[0]?.price).toBe(1234)
    expect(packages[1]?.price).toBe(2200)
    expect(packages[2]?.price).toBe(3700)
    expect(packages.every((plan) => plan.price >= 1234)).toBe(true)
  })
})
