import { describe, expect, it } from 'vitest'
import { buildOrderStages, stageDetail, stageTitle } from '../server/utils/order-stages'

describe('buildOrderStages', () => {
  it('splits a three-stage order into the configured budget and duration ratios', () => {
    const stages = buildOrderStages(3, 10_000, 30)

    expect(stages).toHaveLength(3)
    expect(stages.map((stage) => stage.position)).toEqual([1, 2, 3])
    expect(stages.map((stage) => stage.amount)).toEqual([3400, 3900, 2700])
    expect(stages.map((stage) => stage.durationDays)).toEqual([12, 12, 6])
    expect(stages.reduce((sum, stage) => sum + stage.amount, 0)).toBe(10_000)
    expect(stages[0]?.title).toContain('งวดที่ 1: วางโครงสร้างและร่างงาน')
    expect(stages[1]?.title).toContain('งวดที่ 2: พัฒนางานหลัก')
    expect(stages[2]?.title).toContain('งวดที่ 3: ส่งมอบไฟล์ต้นฉบับ')
  })

  it('keeps the total budget intact when splitting into two stages', () => {
    const stages = buildOrderStages(2, 1000, 4)

    expect(stages.map((stage) => stage.amount)).toEqual([500, 500])
    expect(stages.map((stage) => stage.durationDays)).toEqual([2, 2])
    expect(stages.reduce((sum, stage) => sum + stage.amount, 0)).toBe(1000)
  })

  it('treats a single-stage order as the full budget and duration', () => {
    const stages = buildOrderStages(1, 5000, 7)

    expect(stages).toHaveLength(1)
    expect(stages[0]).toMatchObject({
      position: 1,
      amount: 5000,
      durationDays: 7,
    })
  })

  it('clamps invalid stage counts and keeps every stage at least one day', () => {
    const stages = buildOrderStages(0, 1000, 2)

    expect(stages).toHaveLength(1)
    expect(stages[0]?.amount).toBe(1000)
    expect(stages[0]?.durationDays).toBe(2)

    const many = buildOrderStages(4, 1000, 3)
    expect(many).toHaveLength(4)
    expect(many.reduce((sum, stage) => sum + stage.amount, 0)).toBe(1000)
    expect(many.every((stage) => stage.durationDays >= 1)).toBe(true)
  })
})

describe('stage helpers', () => {
  it('returns Thai titles and details for known positions', () => {
    expect(stageTitle(1)).toBe('ขั้นตอนที่ 1: วางโครงสร้างและร่างงาน')
    expect(stageDetail(2)).toBe('ปรับแก้รายละเอียดตามบรีฟ พร้อมภาพจำลองการใช้งาน')
  })

  it('falls back for unknown positions', () => {
    expect(stageTitle(9)).toBe('ขั้นตอนที่ 9')
    expect(stageDetail(9)).toBe('ส่งมอบงานตามขอบเขตที่ตกลงร่วมกัน')
  })
})
