import {
  DEMO_ACCOUNTS,
  seedCreatorProfiles,
  seedDemoUsers,
  seedJobRequests,
  seedPortfolios,
  seedServices,
} from '../server/database/seed'

const created = await seedDemoUsers()
const profilesCreated = await seedCreatorProfiles()
const portfoliosCreated = await seedPortfolios()
const servicesCreated = await seedServices()
const jobsCreated = await seedJobRequests()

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
    ? `✓ เตรียมโปรไฟล์ครีเอเตอร์ ${profilesCreated} รายการ`
    : '• ไม่พบโปรไฟล์ครีเอเตอร์',
)
console.log(
  portfoliosCreated > 0
    ? `✓ เตรียมผลงานตัวอย่าง ${portfoliosCreated} รายการ`
    : '• ไม่พบผลงานตัวอย่าง',
)
console.log(
  servicesCreated > 0
    ? `✓ เตรียมบริการและแพ็กเกจ ${servicesCreated} รายการ`
    : '• ไม่พบบริการตัวอย่าง',
)
console.log(
  jobsCreated > 0
    ? `✓ เตรียมคำขอจ้างงานตัวอย่าง ${jobsCreated} รายการ`
    : '• ไม่พบคำขอจ้างงานตัวอย่าง',
)
