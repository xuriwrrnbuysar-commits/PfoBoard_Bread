import {
  seedCreatorProfiles,
  seedDemoUsers,
  seedJobRequests,
  seedPortfolios,
  seedServices,
} from '../database/seed'

export default defineNitroPlugin(async () => {
  const flag = process.env.NUXT_SEED_DEMO
  const enabled =
    flag === 'true' || (flag !== 'false' && (import.meta.dev || Boolean(process.env.VERCEL)))

  if (!enabled) return

  try {
    const usersCreated = await seedDemoUsers()
    const profilesCreated = await seedCreatorProfiles()
    const portfoliosCreated = await seedPortfolios()
    const servicesCreated = await seedServices()
    const jobsCreated = await seedJobRequests()

    if (usersCreated.length > 0) {
      console.info(`[pfoboard] seeded demo accounts: ${usersCreated.join(', ')}`)
    }
    if (profilesCreated > 0) {
      console.info(`[pfoboard] seeded creator profiles: ${profilesCreated}`)
    }
    if (portfoliosCreated > 0) {
      console.info(`[pfoboard] seeded demo portfolios: ${portfoliosCreated}`)
    }
    if (servicesCreated > 0) {
      console.info(`[pfoboard] seeded demo services: ${servicesCreated}`)
    }
    if (jobsCreated > 0) {
      console.info(`[pfoboard] seeded demo job requests: ${jobsCreated}`)
    }
  } catch (error) {
    console.error('[pfoboard] failed to seed demo data', error)
  }
})
