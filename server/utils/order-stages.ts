import type { OrderStage } from '#shared/types/order'

const STAGE_TEMPLATES = [
  {
    title: 'วางโครงสร้างและร่างงาน',
    detail: 'ส่งมอบมู้ดบอร์ด โทนสี และแบบร่างเบื้องต้น (ไฟล์ PDF)',
  },
  {
    title: 'พัฒนางานหลัก',
    detail: 'ปรับแก้รายละเอียดตามบรีฟ พร้อมภาพจำลองการใช้งาน',
  },
  {
    title: 'ส่งมอบไฟล์ต้นฉบับ',
    detail: 'ไฟล์ความละเอียดสูงพร้อมคู่มือการใช้งาน',
  },
]

/** แบ่งงบประมาณและระยะเวลาเป็นงวดงานตามจำนวนงวดของคำสั่งจ้าง */
export function buildOrderStages(
  totalStages: number,
  budget: number,
  durationDays: number,
): OrderStage[] {
  const count = Math.max(1, totalStages)
  const ratio = count === 3 ? [0.34, 0.39, 0.27] : Array.from({ length: count }, () => 1 / count)
  const durationRatio =
    count === 3 ? [0.4, 0.4, 0.2] : Array.from({ length: count }, () => 1 / count)

  const stages: OrderStage[] = []
  let allocatedAmount = 0
  let allocatedDays = 0

  for (let index = 0; index < count; index += 1) {
    const template = STAGE_TEMPLATES[index]
    const isLast = index === count - 1
    const amount = isLast
      ? Math.max(0, budget - allocatedAmount)
      : Math.round(budget * (ratio[index] ?? 0))
    const days = isLast
      ? Math.max(1, durationDays - allocatedDays)
      : Math.max(1, Math.round(durationDays * (durationRatio[index] ?? 0)))

    allocatedAmount += amount
    allocatedDays += days

    stages.push({
      position: index + 1,
      title: template ? `งวดที่ ${index + 1}: ${template.title}` : `งวดที่ ${index + 1}`,
      detail: template?.detail ?? 'ส่งมอบงานตามขอบเขตที่ตกลงร่วมกัน',
      durationDays: days,
      amount,
    })
  }

  return stages
}

export function stageTitle(position: number): string {
  const template = STAGE_TEMPLATES[position - 1]
  return template ? `ขั้นตอนที่ ${position}: ${template.title}` : `ขั้นตอนที่ ${position}`
}

export function stageDetail(position: number): string {
  return STAGE_TEMPLATES[position - 1]?.detail ?? 'ส่งมอบงานตามขอบเขตที่ตกลงร่วมกัน'
}
