import { randomUUID } from 'node:crypto'
import { count, eq } from 'drizzle-orm'
import { mockCreators, mockPortfolios } from '#shared/mock'
import { db } from './client'
import {
  creatorProfiles,
  jobRequests,
  portfolios,
  servicePackages,
  serviceReviews,
  services,
  users,
  type NewPortfolioRow,
} from './schema'
import { hashPassword } from '../utils/password'
import { buildServicePackages } from '../utils/service-packages'

interface DemoAccount {
  email: string
  username: string
  password: string
  role: 'creator' | 'client'
  displayName: string
  bio: string
}

/** บัญชีเข้าสู่ระบบทดลอง — อีเมลหลักที่ผู้ใช้คุ้นเคยยังคงใช้ได้เหมือนเดิม */
const CREATOR_CREDENTIALS: Record<string, { email: string; password: string }> = {
  demo_creator: { email: 'demo@pfoboard.th', password: 'demo1234' },
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  ...mockCreators.map((creator) => ({
    email: CREATOR_CREDENTIALS[creator.username]?.email ?? `${creator.username}@pfoboard.th`,
    username: creator.username,
    password: CREATOR_CREDENTIALS[creator.username]?.password ?? 'demo1234',
    role: 'creator' as const,
    displayName: creator.name,
    bio: creator.bio,
  })),
  {
    email: 'client@pfoboard.th',
    username: 'demo_client',
    password: 'client1234',
    role: 'client',
    displayName: 'คุณลูกค้าใจดี',
    bio: 'กำลังมองหาครีเอเตอร์สำหรับแบรนด์กาแฟออร์แกนิก',
  },
]

interface DemoCreatorProfile {
  username: string
  specialties: string
  rating: number
  completedJobs: number
  responseTime: string
  startingPrice: number
  available: boolean
  coverImage: string | null
}

const DEMO_CREATOR_PROFILES: DemoCreatorProfile[] = mockCreators.map((creator) => ({
  username: creator.username,
  specialties: creator.specialties,
  rating: creator.rating,
  completedJobs: creator.completedJobs,
  responseTime: creator.responseTime,
  startingPrice: creator.startingPrice,
  available: creator.available,
  coverImage: creator.coverImage,
}))

type DemoPortfolio = Omit<NewPortfolioRow, 'creatorId' | 'createdAt'> & {
  creatorUsername: string
  publishedAt: Date
}

const DEMO_PORTFOLIOS: DemoPortfolio[] = mockPortfolios.map((portfolio) => ({
  id: portfolio.id,
  creatorUsername: portfolio.creatorUsername,
  title: portfolio.title,
  category: portfolio.category,
  tags: portfolio.tags,
  description: portfolio.description,
  coverImage: portfolio.coverImage,
  images: JSON.stringify(portfolio.images),
  tools: JSON.stringify(portfolio.tools),
  processSteps: JSON.stringify(portfolio.processSteps),
  startingPrice: portfolio.startingPrice,
  likes: portfolio.likes,
  views: portfolio.views,
  status: portfolio.status,
  publishedAt: new Date(portfolio.publishedAt),
}))

/**
 * Insert the demo accounts that do not exist yet. Safe to call on every boot.
 * Auto-seeding is dev-only; run `npm run db:seed` to seed manually in prod.
 */
export async function seedDemoUsers(): Promise<string[]> {
  const created: string[] = []

  for (const account of DEMO_ACCOUNTS) {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, account.email))
      .limit(1)

    if (existing.length > 0) continue

    await db
      .insert(users)
      .values({
        id: randomUUID(),
        email: account.email,
        username: account.username,
        passwordHash: await hashPassword(account.password),
        role: account.role,
        displayName: account.displayName,
        bio: account.bio,
      })
      .onConflictDoNothing()

    created.push(account.email)
  }

  return created
}

async function findUserIdByUsername(username: string): Promise<string | null> {
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, username))
    .limit(1)
  return row?.id ?? null
}

/** Insert or refresh creator stats for demo creators. */
export async function seedCreatorProfiles(): Promise<number> {
  let processed = 0

  for (const profile of DEMO_CREATOR_PROFILES) {
    const userId = await findUserIdByUsername(profile.username)
    if (!userId) continue

    await db
      .insert(creatorProfiles)
      .values({
        userId,
        specialties: profile.specialties,
        rating: profile.rating,
        completedJobs: profile.completedJobs,
        responseTime: profile.responseTime,
        startingPrice: profile.startingPrice,
        available: profile.available,
        coverImage: profile.coverImage,
      })
      .onConflictDoUpdate({
        target: creatorProfiles.userId,
        set: {
          specialties: profile.specialties,
          rating: profile.rating,
          completedJobs: profile.completedJobs,
          responseTime: profile.responseTime,
          startingPrice: profile.startingPrice,
          available: profile.available,
          coverImage: profile.coverImage,
        },
      })

    processed += 1
  }

  return processed
}

/** Insert or refresh demo portfolios. Requires demo creators. */
export async function seedPortfolios(): Promise<number> {
  let processed = 0

  for (const item of DEMO_PORTFOLIOS) {
    const creatorId = await findUserIdByUsername(item.creatorUsername)
    if (!creatorId) continue

    const { creatorUsername: _creatorUsername, ...values } = item
    const row = { ...values, creatorId }

    await db
      .insert(portfolios)
      .values(row)
      .onConflictDoUpdate({
        target: portfolios.id,
        set: {
          creatorId: row.creatorId,
          title: row.title,
          category: row.category,
          tags: row.tags,
          description: row.description,
          coverImage: row.coverImage,
          images: row.images,
          tools: row.tools,
          processSteps: row.processSteps,
          startingPrice: row.startingPrice,
          likes: row.likes,
          views: row.views,
          status: row.status,
          publishedAt: row.publishedAt,
        },
      })

    processed += 1
  }

  return processed
}

/** Insert or refresh demo service packages and reviews for every portfolio. */
export async function seedServices(): Promise<number> {
  let processed = 0

  for (const portfolio of mockPortfolios) {
    const creatorId = await findUserIdByUsername(portfolio.creatorUsername)
    if (!creatorId) continue

    const creator = mockCreators.find((item) => item.username === portfolio.creatorUsername)
    const rating = creator?.rating ?? 4.8
    const reviews = creator?.reviews ?? []

    await db
      .insert(services)
      .values({
        id: portfolio.id,
        creatorId,
        portfolioId: portfolio.id,
        title: portfolio.title,
        category: portfolio.category,
        description: portfolio.description,
        coverImage: portfolio.coverImage,
        images: JSON.stringify(portfolio.images),
        rating,
        reviewCount: reviews.length,
        status: portfolio.status,
      })
      .onConflictDoUpdate({
        target: services.id,
        set: {
          creatorId,
          portfolioId: portfolio.id,
          title: portfolio.title,
          category: portfolio.category,
          description: portfolio.description,
          coverImage: portfolio.coverImage,
          images: JSON.stringify(portfolio.images),
          rating,
          reviewCount: reviews.length,
          status: portfolio.status,
        },
      })

    for (const plan of buildServicePackages(portfolio.startingPrice, portfolio.category)) {
      await db
        .insert(servicePackages)
        .values({
          id: `${portfolio.id}-${plan.key}`,
          serviceId: portfolio.id,
          name: plan.name,
          price: plan.price,
          description: plan.description,
          deliverables: JSON.stringify(plan.deliverables),
          revisions: plan.revisions,
          deliveryDays: plan.deliveryDays,
          recommended: plan.recommended,
          sortOrder: plan.sortOrder,
        })
        .onConflictDoUpdate({
          target: servicePackages.id,
          set: {
            serviceId: portfolio.id,
            name: plan.name,
            price: plan.price,
            description: plan.description,
            deliverables: JSON.stringify(plan.deliverables),
            revisions: plan.revisions,
            deliveryDays: plan.deliveryDays,
            recommended: plan.recommended,
            sortOrder: plan.sortOrder,
          },
        })
    }

    for (const [index, review] of reviews.entries()) {
      await db
        .insert(serviceReviews)
        .values({
          id: `${portfolio.id}-review-${index}`,
          serviceId: portfolio.id,
          author: review.author,
          project: review.project,
          rating: review.rating,
          text: review.text,
        })
        .onConflictDoUpdate({
          target: serviceReviews.id,
          set: {
            serviceId: portfolio.id,
            author: review.author,
            project: review.project,
            rating: review.rating,
            text: review.text,
          },
        })
    }

    processed += 1
  }

  return processed
}

/** สร้างคำขอจ้างงานตัวอย่างให้บัญชีครีเอเตอร์ทดลอง */
export async function seedJobRequests(): Promise<number> {
  const creatorId = await findUserIdByUsername('demo_creator')
  if (!creatorId) return 0

  const demoClientId = await findUserIdByUsername('demo_client')

  const rows = [
    {
      id: 'demo-job-1',
      code: 'PFB-2026-0186',
      clientId: demoClientId,
      clientName: 'คุณกานต์',
      clientProject: 'ร้านกาแฟ Kinship',
      title: 'ออกแบบอัตลักษณ์ร้านกาแฟ',
      budget: 8500,
      durationDays: 10,
      status: 'new' as const,
      stage: 0,
      totalStages: 3,
    },
    {
      id: 'demo-job-2',
      code: 'PFB-2026-0187',
      clientId: demoClientId,
      clientName: 'คุณพิมพ์',
      clientProject: 'ร้านขนมอบอุ่น',
      title: 'ออกแบบฉลากขนมอบ',
      budget: 4200,
      durationDays: 7,
      status: 'new' as const,
      stage: 0,
      totalStages: 3,
    },
    {
      id: 'demo-job-3',
      code: 'PFB-2026-0142',
      clientName: 'คุณณิชา',
      clientProject: 'ชาสมุนไพร Roots',
      title: 'บรรจุภัณฑ์ชาสมุนไพร',
      budget: 12000,
      durationDays: 14,
      status: 'in_progress' as const,
      stage: 2,
      totalStages: 3,
    },
    {
      id: 'demo-job-4',
      code: 'PFB-2026-0130',
      clientName: 'คุณภีม',
      clientProject: 'ร้านเบเกอรี่โฮมเมด',
      title: 'โลโก้ร้านเบเกอรี่',
      budget: 3500,
      durationDays: 5,
      status: 'completed' as const,
      stage: 3,
      totalStages: 3,
    },
  ]

  for (const row of rows) {
    await db
      .insert(jobRequests)
      .values({ ...row, creatorId })
      .onConflictDoUpdate({
        target: jobRequests.id,
        set: { ...row, creatorId },
      })
  }

  return rows.length
}

let ensurePromise: Promise<void> | null = null

/**
 * Make sure demo data exists before serving a request. On serverless hosts the
 * SQLite file in /tmp starts empty on every cold instance, so pages would 404
 * even though the seed plugin already ran on another instance.
 */
export function ensureDemoData(): Promise<void> {
  ensurePromise ??= (async () => {
    const [userCount] = await db.select({ value: count() }).from(users)
    const [portfolioCount] = await db.select({ value: count() }).from(portfolios)
    const [serviceCount] = await db.select({ value: count() }).from(services)
    const [jobCount] = await db.select({ value: count() }).from(jobRequests)

    if (Number(userCount?.value ?? 0) === 0) {
      await seedDemoUsers()
    }

    if (Number(portfolioCount?.value ?? 0) === 0) {
      await seedCreatorProfiles()
      await seedPortfolios()
    }

    if (Number(serviceCount?.value ?? 0) === 0) {
      await seedServices()
    }

    if (Number(jobCount?.value ?? 0) === 0) {
      await seedJobRequests()
    }
  })().catch((error: unknown) => {
    ensurePromise = null
    throw error
  })

  return ensurePromise
}
