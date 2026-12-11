import {
  DEMO_ACCOUNTS,
  seedCreatorProfiles,
  seedDemoUsers,
  seedPortfolios,
} from '../server/database/seed'

const created = await seedDemoUsers()
const profilesCreated = await seedCreatorProfiles()
const portfoliosCreated = await seedPortfolios()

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
  profilesCreated > 0
    ? `✓ สร้างโปรไฟล์ครีเอเตอร์ ${profilesCreated} รายการ`
    : '• โปรไฟล์ครีเอเตอร์มีอยู่ครบแล้ว',
)
console.log(
  portfoliosCreated > 0
    ? `✓ สร้างผลงานตัวอย่าง ${portfoliosCreated} รายการ`
    : '• ผลงานตัวอย่างมีอยู่ครบแล้ว',
)
