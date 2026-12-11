import { seedDemoUsers } from '../database/seed'

export default defineNitroPlugin(async () => {
  const flag = process.env.NUXT_SEED_DEMO
  const enabled = flag === 'true' || (flag !== 'false' && import.meta.dev)

  if (!enabled) return

  try {
    const created = await seedDemoUsers()
    if (created.length > 0) {
      console.info(`[pfoboard] seeded demo accounts: ${created.join(', ')}`)
    }
  } catch (error) {
    console.error('[pfoboard] failed to seed demo accounts', error)
  }
})
