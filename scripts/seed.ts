import { DEMO_ACCOUNTS, seedDemoServices, seedDemoUsers } from '../server/database/seed'

const created = await seedDemoUsers()
const createdServices = await seedDemoServices()

if (created.length > 0) {
  console.log(`✓ สร้างบัญชีตัวอย่าง ${created.length} บัญชี:`)
  for (const email of created) {
    const account = DEMO_ACCOUNTS.find((item) => item.email === email)
    console.log(`  • ${email} / ${account?.password}`)
  }
} else {
  console.log('• บัญชีตัวอย่างมีอยู่ครบแล้ว ไม่มีการเปลี่ยนแปลง')
}

console.log(
  createdServices > 0
    ? `✓ สร้างบริการตัวอย่าง ${createdServices} รายการ`
    : '• บริการตัวอย่างมีอยู่ครบแล้ว ไม่มีการเปลี่ยนแปลง',
)
