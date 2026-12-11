import { seedDemoServices, seedDemoUsers } from '../database/seed'

export default defineNitroPlugin(async () => {
  const flag = process.env.NUXT_SEED_DEMO
  const enabled =
    flag === 'true' || (flag !== 'false' && (import.meta.dev || Boolean(process.env.VERCEL)))

  if (!enabled) return

  try {
    const usersCreated = await seedDemoUsers()
    const servicesCreated = await seedDemoServices()

    if (usersCreated.length > 0) {
      console.info(`[pfoboard] seeded demo accounts: ${usersCreated.join(', ')}`)
    }
    if (servicesCreated > 0) {
      console.info(`[pfoboard] seeded demo services: ${servicesCreated}`)
    }
  } catch (error) {
    console.error('[pfoboard] failed to seed demo data', error)
  }
})
