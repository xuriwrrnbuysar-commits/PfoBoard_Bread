import { randomUUID } from 'node:crypto'
import { count, eq } from 'drizzle-orm'
import { categoryLabel, mockCreators, mockPortfolios } from '#shared/mock'
import { db } from './client'
import {
  creatorProfiles,
  portfolios,
  servicePackages,
  serviceReviews,
  services,
  users,
  type NewPortfolioRow,
} from './schema'
import { hashPassword } from '../utils/password'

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

const CATEGORY_DELIVERABLES: Record<string, string[]> = {
  branding: ['โลโก้พร้อมใช้', 'คู่มือแบรนด์', 'ตัวอย่างการใช้งาน'],
  packaging: ['แบบบรรจุภัณฑ์', 'ฉลากสินค้า', 'ไฟล์พร้อมพิมพ์'],
  uiux: ['หน้าจอต้นแบบ', 'ไฟล์ส่งต่อทีมพัฒนา', 'ตัวอย่างการใช้งาน'],
  illustration: ['ภาพประกอบ', 'ไฟล์ความละเอียดสูง', 'ขนาดสำหรับโซเชียล'],
  photo: ['ภาพที่ปรับแต่งแล้ว', 'ไฟล์สำหรับโซเชียล', 'สิทธิ์ใช้งานเต็ม'],
  marketing: ['แผนคอนเทนต์', 'ข้อความโฆษณา', 'ตัวอย่างภาพโพสต์'],
}

interface PackagePlan {
  key: string
  name: string
  multiplier: number
  deliveryDays: number
  revisions: number
  scope: string
  recommended: boolean
}

const PACKAGE_PLANS: PackagePlan[] = [
  { key: 'basic', name: 'แพ็กเกจเริ่มต้น', multiplier: 1, deliveryDays: 5, revisions: 2, scope: '1 ชิ้นงาน', recommended: false },
  { key: 'standard', name: 'แพ็กเกจมาตรฐาน', multiplier: 1.8, deliveryDays: 10, revisions: 3, scope: '2 ชิ้นงาน', recommended: true },
  { key: 'premium', name: 'แพ็กเกจพรีเมียม', multiplier: 3, deliveryDays: 14, revisions: 5, scope: 'ครบชุด', recommended: false },
]

function packagePrice(base: number, multiplier: number): number {
  return Math.max(base, Math.round((base * multiplier) / 100) * 100)
}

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

    for (const [index, plan] of PACKAGE_PLANS.entries()) {
      const deliverables = [
        ...(CATEGORY_DELIVERABLES[portfolio.category] ?? ['ไฟล์พร้อมใช้งาน']),
        `แก้ไขได้ ${plan.revisions} ครั้ง`,
      ]

      await db
        .insert(servicePackages)
        .values({
          id: `${portfolio.id}-${plan.key}`,
          serviceId: portfolio.id,
          name: plan.name,
          price: packagePrice(portfolio.startingPrice, plan.multiplier),
          description: `${categoryLabel(portfolio.category)} ${plan.scope} • ส่งมอบ ${plan.deliveryDays} วัน`,
          deliverables: JSON.stringify(deliverables),
          revisions: plan.revisions,
          deliveryDays: plan.deliveryDays,
          recommended: plan.recommended,
          sortOrder: index,
        })
        .onConflictDoUpdate({
          target: servicePackages.id,
          set: {
            serviceId: portfolio.id,
            name: plan.name,
            price: packagePrice(portfolio.startingPrice, plan.multiplier),
            description: `${categoryLabel(portfolio.category)} ${plan.scope} • ส่งมอบ ${plan.deliveryDays} วัน`,
            deliverables: JSON.stringify(deliverables),
            revisions: plan.revisions,
            deliveryDays: plan.deliveryDays,
            recommended: plan.recommended,
            sortOrder: index,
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
  })().catch((error: unknown) => {
    ensurePromise = null
    throw error
  })

  return ensurePromise
}
