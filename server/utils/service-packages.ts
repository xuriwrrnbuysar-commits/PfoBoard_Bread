import { categoryLabel } from '#shared/mock'

export interface ServicePackagePlan {
  key: string
  name: string
  price: number
  description: string
  deliverables: string[]
  revisions: number
  deliveryDays: number
  recommended: boolean
  sortOrder: number
}

const CATEGORY_DELIVERABLES: Record<string, string[]> = {
  branding: ['โลโก้พร้อมใช้', 'คู่มือแบรนด์', 'ตัวอย่างการใช้งาน'],
  packaging: ['แบบบรรจุภัณฑ์', 'ฉลากสินค้า', 'ไฟล์พร้อมพิมพ์'],
  uiux: ['หน้าจอต้นแบบ', 'ไฟล์ส่งต่อทีมพัฒนา', 'ตัวอย่างการใช้งาน'],
  illustration: ['ภาพประกอบ', 'ไฟล์ความละเอียดสูง', 'ขนาดสำหรับโซเชียล'],
  photo: ['ภาพที่ปรับแต่งแล้ว', 'ไฟล์สำหรับโซเชียล', 'สิทธิ์ใช้งานเต็ม'],
  marketing: ['แผนคอนเทนต์', 'ข้อความโฆษณา', 'ตัวอย่างภาพโพสต์'],
}

const PACKAGE_PLANS = [
  { key: 'basic', name: 'แพ็กเกจเริ่มต้น', multiplier: 1, deliveryDays: 5, revisions: 2, scope: '1 ชิ้นงาน', recommended: false },
  { key: 'standard', name: 'แพ็กเกจมาตรฐาน', multiplier: 1.8, deliveryDays: 10, revisions: 3, scope: '2 ชิ้นงาน', recommended: true },
  { key: 'premium', name: 'แพ็กเกจพรีเมียม', multiplier: 3, deliveryDays: 14, revisions: 5, scope: 'ครบชุด', recommended: false },
] as const

function packagePrice(base: number, multiplier: number): number {
  return Math.max(base, Math.round((base * multiplier) / 100) * 100)
}

/** สร้างแพ็กเกจมาตรฐาน 3 ระดับจากราคาเริ่มต้นของบริการ */
export function buildServicePackages(basePrice: number, category: string): ServicePackagePlan[] {
  return PACKAGE_PLANS.map((plan, index) => ({
    key: plan.key,
    name: plan.name,
    price: packagePrice(basePrice, plan.multiplier),
    description: `${categoryLabel(category)} ${plan.scope} • ส่งมอบ ${plan.deliveryDays} วัน`,
    deliverables: [
      ...(CATEGORY_DELIVERABLES[category] ?? ['ไฟล์พร้อมใช้งาน']),
      `แก้ไขได้ ${plan.revisions} ครั้ง`,
    ],
    revisions: plan.revisions,
    deliveryDays: plan.deliveryDays,
    recommended: plan.recommended,
    sortOrder: index,
  }))
}
