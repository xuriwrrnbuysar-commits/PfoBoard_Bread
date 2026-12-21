import { randomUUID } from 'node:crypto'
import { count, eq, inArray } from 'drizzle-orm'
import { mockCategories, mockCreators, mockPortfolios } from '#shared/mock'
import { db } from './client'
import {
  auditLogs,
  categories,
  collectionItems,
  collections,
  conversationReads,
  creatorProfiles,
  escrowPayments,
  featuredItems,
  jobRequests,
  messages,
  notifications,
  orderStageComments,
  orderStageFiles,
  portfolios,
  reports,
  servicePackages,
  serviceReviews,
  services,
  siteBanners,
  tags,
  transactions,
  userBlocks,
  users,
  type NewPortfolioRow,
} from './schema'
import { hashPassword } from '../utils/password'
import { buildServicePackages } from '../utils/service-packages'

interface DemoAccount {
  email: string
  username: string
  password: string
  role: 'creator' | 'client' | 'admin'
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
  {
    email: 'admin@pfoboard.th',
    username: 'demo_admin',
    password: 'admin1234',
    role: 'admin',
    displayName: 'ทีมดูแลระบบ PfoBoard',
    bio: 'ผู้ดูแลแพลตฟอร์ม PfoBoard',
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
        emailVerifiedAt: new Date(),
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
      clientId: demoClientId,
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
      clientId: demoClientId,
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

/** สร้างการแจ้งเตือนและประวัติการชำระเงินตัวอย่าง */
export async function seedNotificationsAndTransactions(): Promise<number> {
  const creatorId = await findUserIdByUsername('demo_creator')
  const clientId = await findUserIdByUsername('demo_client')
  if (!creatorId || !clientId) return 0

  const now = Date.now()
  const notificationRows = [
    {
      id: 'demo-notify-1',
      userId: creatorId,
      type: 'request',
      title: 'มีคำขอจ้างงานใหม่',
      body: 'คุณกานต์ • ร้านกาแฟ Kinship • ออกแบบอัตลักษณ์ร้านกาแฟ',
      link: '/dashboard/orders/demo-job-1',
      isRead: false,
      createdAt: new Date(now - 5 * 60 * 1000),
    },
    {
      id: 'demo-notify-2',
      userId: creatorId,
      type: 'request',
      title: 'มีคำขอจ้างงานใหม่',
      body: 'คุณพิมพ์ • ร้านขนมอบอุ่น • ออกแบบฉลากขนมอบ',
      link: '/dashboard/orders/demo-job-2',
      isRead: false,
      createdAt: new Date(now - 60 * 60 * 1000),
    },
    {
      id: 'demo-notify-3',
      userId: creatorId,
      type: 'progress',
      title: 'งานกำลังดำเนินการ',
      body: 'ชาสมุนไพร Roots • งวดที่ 2 กำลังดำเนินการ',
      link: '/dashboard/orders/demo-job-3',
      isRead: true,
      createdAt: new Date(now - 24 * 60 * 60 * 1000),
    },
    {
      id: 'demo-notify-4',
      userId: clientId,
      type: 'progress',
      title: 'ส่งคำขอจ้างงานสำเร็จ',
      body: 'ร้านกาแฟ Kinship • รอครีเอเตอร์ตอบรับ',
      link: '/dashboard/orders/demo-job-1',
      isRead: false,
      createdAt: new Date(now - 30 * 60 * 1000),
    },
    {
      id: 'demo-notify-5',
      userId: clientId,
      type: 'progress',
      title: 'คำขอจ้างงานถูกสร้างแล้ว',
      body: 'ร้านขนมอบอุ่น • รอครีเอเตอร์ตอบรับ',
      link: '/dashboard/orders/demo-job-2',
      isRead: true,
      createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000),
    },
  ]

  for (const row of notificationRows) {
    await db.insert(notifications).values(row).onConflictDoNothing()
  }

  const transactionRows = [
    {
      id: 'demo-txn-1',
      code: 'TXN-2026-0891',
      userId: creatorId,
      orderId: 'demo-job-4',
      orderCode: 'PFB-2026-0130',
      label: 'รับเงินค่าจ้าง • โลโก้ร้านเบเกอรี่',
      amount: 3500,
      status: 'success' as const,
      createdAt: new Date(now - 7 * 24 * 60 * 60 * 1000),
    },
    {
      id: 'demo-txn-2',
      code: 'TXN-2026-0864',
      userId: creatorId,
      orderId: 'demo-job-3',
      orderCode: 'PFB-2026-0142',
      label: 'รับมัดจำงวดที่ 1 • บรรจุภัณฑ์ชาสมุนไพร',
      amount: 6000,
      status: 'success' as const,
      createdAt: new Date(now - 3 * 24 * 60 * 60 * 1000),
    },
    {
      id: 'demo-txn-3',
      code: 'TXN-2026-0902',
      userId: clientId,
      orderId: 'demo-job-1',
      orderCode: 'PFB-2026-0186',
      label: 'มัดจำคำสั่งจ้าง • ออกแบบอัตลักษณ์ร้านกาแฟ',
      amount: 4250,
      status: 'pending' as const,
      createdAt: new Date(now - 20 * 60 * 1000),
    },
    {
      id: 'demo-txn-4',
      code: 'TXN-2026-0840',
      userId: clientId,
      orderId: 'demo-job-2',
      orderCode: 'PFB-2026-0187',
      label: 'มัดจำคำสั่งจ้าง • ออกแบบฉลากขนมอบ',
      amount: 2100,
      status: 'success' as const,
      createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000),
    },
  ]

  for (const row of transactionRows) {
    await db.insert(transactions).values(row).onConflictDoNothing()
  }

  return notificationRows.length + transactionRows.length
}

/** สร้างคอลเลกชันผลงานตัวอย่าง */
export async function seedCollections(): Promise<number> {
  const userId = await findUserIdByUsername('demo_client')
  if (!userId) return 0

  const portfolioRows = await db
    .select({ id: portfolios.id })
    .from(portfolios)
    .limit(12)

  if (!portfolioRows.length) return 0

  const now = Date.now()
  const boards = [
    {
      id: 'demo-collection-1',
      name: 'ไอเดียโลโก้และแบรนด์',
      description: 'ผลงานแบรนด์ที่ชอบไว้ใช้อ้างอิง',
      itemIds: portfolioRows.slice(0, 6).map((row) => row.id),
      updatedAt: new Date(now - 1 * 24 * 60 * 60 * 1000),
    },
    {
      id: 'demo-collection-2',
      name: 'ภาพประกอบโทนอุ่น',
      description: 'ภาพประกอบและกราฟิกโทนอุ่น',
      itemIds: portfolioRows.slice(6, 9).map((row) => row.id),
      updatedAt: new Date(now - 3 * 24 * 60 * 60 * 1000),
    },
    {
      id: 'demo-collection-3',
      name: 'บรรจุภัณฑ์สินค้า',
      description: 'แพ็กเกจจิงและฉลากที่น่าสนใจ',
      itemIds: portfolioRows.slice(9, 12).map((row) => row.id),
      updatedAt: new Date(now - 7 * 24 * 60 * 60 * 1000),
    },
  ]

  let processed = 0

  for (const board of boards) {
    if (!board.itemIds.length) continue

    await db
      .insert(collections)
      .values({
        id: board.id,
        userId,
        name: board.name,
        description: board.description,
        updatedAt: board.updatedAt,
      })
      .onConflictDoNothing()

    for (const portfolioId of board.itemIds) {
      await db
        .insert(collectionItems)
        .values({ id: randomUUID(), collectionId: board.id, portfolioId })
        .onConflictDoNothing()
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
/** สร้างไฟล์และความคิดเห็นตัวอย่างในพื้นที่ทำงาน */
export async function seedWorkspaceContent(): Promise<number> {
  const creatorId = await findUserIdByUsername('demo_creator')
  const clientId = await findUserIdByUsername('demo_client')
  if (!creatorId || !clientId) return 0

  const now = Date.now()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300"><rect width="480" height="300" fill="#F2E8D5"/><rect x="40" y="40" width="400" height="220" rx="8" fill="#FFFFFF" stroke="#8B5E3C" stroke-width="3"/><text x="240" y="130" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#8B5E3C">Draft Concept</text><text x="240" y="170" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#4A443C">แนวทางบรรจุภัณฑ์ชาสมุนไพร</text></svg>`
  const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

  await db
    .insert(orderStageFiles)
    .values({
      id: 'demo-stage-file-1',
      orderId: 'demo-job-3',
      stage: 1,
      fileName: 'draft_concept_v1.svg',
      mimeType: 'image/svg+xml',
      sizeBytes: Buffer.byteLength(svg),
      dataUrl,
      uploadedBy: creatorId,
      createdAt: new Date(now - 3 * 24 * 60 * 60 * 1000),
    })
    .onConflictDoNothing()

  await db
    .insert(orderStageComments)
    .values([
      {
        id: 'demo-stage-comment-1',
        orderId: 'demo-job-3',
        stage: 1,
        userId: creatorId,
        body: 'แนบร่างแนวคิด 2 แบบมาให้ตรวจสอบครับ เลือกแนวทางที่ชอบได้เลย',
        createdAt: new Date(now - 3 * 24 * 60 * 60 * 1000),
      },
      {
        id: 'demo-stage-comment-2',
        orderId: 'demo-job-3',
        stage: 1,
        userId: clientId,
        body: 'ชอบแบบที่สองครับ ขอให้เพิ่มโทนสีเขียวสมุนไพรอีกนิด',
        createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000),
      },
    ])
    .onConflictDoNothing()

  return 2
}

/** สร้างข้อความและไฟล์ตัวอย่างสำหรับห้องแชท */
export async function seedMessages(): Promise<number> {
  const creatorId = await findUserIdByUsername('demo_creator')
  const clientId = await findUserIdByUsername('demo_client')
  if (!creatorId || !clientId) return 0

  const now = Date.now()
  const hour = 60 * 60 * 1000
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="260"><rect width="420" height="260" fill="#F2E8D5"/><rect x="30" y="30" width="360" height="200" rx="10" fill="#FFFFFF" stroke="#8B5E3C" stroke-width="3"/><text x="210" y="120" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#8B5E3C">Draft v1</text><text x="210" y="155" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#4A443C">ชาสมุนไพร Roots</text></svg>`
  const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

  await db
    .insert(messages)
    .values([
      {
        id: 'demo-msg-1',
        orderId: 'demo-job-3',
        senderId: creatorId,
        body: 'สวัสดีครับ ส่งไฟล์ร่างเบื้องต้นให้ตรวจสอบนะครับ',
        createdAt: new Date(now - 2 * hour),
      },
      {
        id: 'demo-msg-2',
        orderId: 'demo-job-3',
        senderId: creatorId,
        body: '',
        fileName: 'draft_v1.svg',
        mimeType: 'image/svg+xml',
        sizeBytes: Buffer.byteLength(svg),
        dataUrl,
        createdAt: new Date(now - 2 * hour + 60 * 1000),
      },
      {
        id: 'demo-msg-3',
        orderId: 'demo-job-3',
        senderId: clientId,
        body: 'ได้รับไฟล์แล้วครับ เดี๋ยวตรวจดูแล้วแจ้งกลับนะครับ',
        createdAt: new Date(now - 1.8 * hour),
      },
      {
        id: 'demo-msg-4',
        orderId: 'demo-job-1',
        senderId: clientId,
        body: 'สวัสดีครับ สนใจจ้างออกแบบอัตลักษณ์ร้านกาแฟครับ',
        createdAt: new Date(now - 5 * hour),
      },
      {
        id: 'demo-msg-5',
        orderId: 'demo-job-1',
        senderId: creatorId,
        body: 'สวัสดีครับ ยินดีครับ แจ้งรายละเอียดเพิ่มเติมได้เลย',
        createdAt: new Date(now - 4.5 * hour),
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(conversationReads)
    .values([
      {
        id: 'demo-read-1',
        orderId: 'demo-job-3',
        userId: creatorId,
        lastReadAt: new Date(now - 2.5 * hour),
      },
      {
        id: 'demo-read-2',
        orderId: 'demo-job-3',
        userId: clientId,
        lastReadAt: new Date(now - 30 * 60 * 1000),
      },
      {
        id: 'demo-read-3',
        orderId: 'demo-job-1',
        userId: creatorId,
        lastReadAt: new Date(now - 4.7 * hour),
      },
    ])
    .onConflictDoNothing()

  return 5
}

/** สร้างประวัติการชำระเงินมัดจำตัวอย่าง */
export async function seedEscrowPayments(): Promise<number> {
  const now = Date.now()
  await db
    .insert(escrowPayments)
    .values({
      id: 'demo-escrow-1',
      code: 'ESC-2026-0101',
      orderId: 'demo-job-3',
      stage: 1,
      amount: 4080,
      fee: 122,
      total: 4202,
      method: 'promptpay',
      status: 'released',
      paidAt: new Date(now - 4 * 24 * 60 * 60 * 1000),
    })
    .onConflictDoNothing()

  return 1
}

/** สร้างรายงานและรายการบล็อกตัวอย่าง */
export async function seedReportsAndBlocks(): Promise<number> {
  const clientId = await findUserIdByUsername('demo_client')
  const creatorId = await findUserIdByUsername('demo_creator')
  const blockedIds: Array<{ username: string; userId: string | null }> = [
    { username: 'kittipop_art', userId: await findUserIdByUsername('kittipop_art') },
    { username: 'thanapat_design', userId: await findUserIdByUsername('thanapat_design') },
  ]

  if (clientId) {
    const now = Date.now()
    const hours = 60 * 60 * 1000

    for (const [index, item] of blockedIds.entries()) {
      if (!item.userId) continue
      await db
        .insert(userBlocks)
        .values({
          id: `demo-block-${index + 1}`,
          blockerId: clientId,
          blockedUserId: item.userId,
          createdAt: new Date(now - (index === 0 ? 2 : 5) * 24 * hours),
        })
        .onConflictDoNothing()
    }

    await db
      .insert(reports)
      .values([
        {
          id: 'demo-report-1',
          reporterId: clientId,
          targetType: 'user',
          targetRef: 'kittipop_art',
          reason: 'สแปมหรือหลอกลวง',
          detail: 'ส่งข้อความชักชวนไปทำงานนอกระบบหลายครั้ง',
          status: 'pending',
          createdAt: new Date(now - 2 * 24 * hours),
        },
        {
          id: 'demo-report-2',
          reporterId: creatorId ?? clientId,
          targetType: 'portfolio',
          targetRef: 'cafe-brand-identity',
          reason: 'ละเมิดลิขสิทธิ์ / แอบอ้างผลงาน',
          detail: 'ผลงานคล้ายกับงานที่เผยแพร่ก่อนหน้า',
          status: 'reviewing',
          createdAt: new Date(now - 6 * 24 * hours),
        },
      ])
      .onConflictDoNothing()
  }

  return 4
}

/** สร้างข้อมูลตั้งต้นสำหรับหน้าผู้ดูแลระบบ */
export async function seedAdminContent(): Promise<void> {
  const adminId = await findUserIdByUsername('demo_admin')
  const now = Date.now()
  const hour = 60 * 60 * 1000

  await db
    .insert(categories)
    .values(
      mockCategories
        .filter((item) => item.id !== 'all')
        .map((item, index) => ({
          id: item.id,
          name: item.label,
          description: `ผลงานและบริการด้าน${item.label}`,
          active: true,
          sortOrder: index + 1,
        })),
    )
    .onConflictDoNothing()

  // ซ่อมแท็กตัวอย่างรุ่นเก่าที่เคยบันทึกทั้งข้อความรวมเป็นแท็กเดียว
  const existingTags = await db.select({ id: tags.id, name: tags.name }).from(tags)
  const malformedDemoTagIds = existingTags
    .filter((row) => row.id.startsWith('demo-tag-') && row.name.includes('•'))
    .map((row) => row.id)
  if (malformedDemoTagIds.length) {
    await db.delete(tags).where(inArray(tags.id, malformedDemoTagIds))
  }

  const tagNames = [
    ...new Set(
      mockPortfolios.flatMap((item) =>
        item.tags
          .split('•')
          .map((tag) => tag.trim())
          .filter(Boolean),
      ),
    ),
  ]
  await db
    .insert(tags)
    .values(
      tagNames.slice(0, 24).map((name, index) => ({
        id: `demo-tag-${index + 1}`,
        name,
      })),
    )
    .onConflictDoNothing()

  await db
    .insert(siteBanners)
    .values([
      {
        id: 'demo-banner-1',
        title: 'แคมเปญครีเอเตอร์หน้าใหม่',
        subtitle: 'ค้นพบผลงานสดใหม่จากครีเอเตอร์ทั่วประเทศ',
        imageUrl: '/images/hero-studio.svg',
        linkUrl: '/search',
        status: 'published',
        sortOrder: 1,
        createdAt: new Date(now - 6 * 24 * hour),
        updatedAt: new Date(now - 2 * 24 * hour),
      },
      {
        id: 'demo-banner-2',
        title: 'ประกาศอัปเดตระบบบัญชีกลาง',
        subtitle: 'คุ้มครองการจ่ายเงินทุกงวดอย่างโปร่งใส',
        imageUrl: '/images/work-brand-coffee.svg',
        linkUrl: '/about',
        status: 'draft',
        sortOrder: 2,
        createdAt: new Date(now - 3 * 24 * hour),
        updatedAt: new Date(now - 1 * 24 * hour),
      },
    ])
    .onConflictDoNothing()

  const featuredRows: Array<typeof featuredItems.$inferInsert> = []
  for (const [index, creator] of mockCreators.slice(0, 2).entries()) {
    const userId = await findUserIdByUsername(creator.username)
    if (userId) {
      featuredRows.push({
        id: `demo-featured-creator-${index + 1}`,
        type: 'creator',
        refId: userId,
        label: `ตำแหน่ง: ครีเอเตอร์มาแรง #${index + 1}`,
        pinned: true,
      })
    }
  }
  for (const [index, portfolio] of mockPortfolios.slice(0, 2).entries()) {
    featuredRows.push({
      id: `demo-featured-portfolio-${index + 1}`,
      type: 'portfolio',
      refId: portfolio.id,
      label: `ตำแหน่ง: ผลงานแนะนำ #${index + 1}`,
      pinned: true,
    })
  }
  if (featuredRows.length) {
    await db.insert(featuredItems).values(featuredRows).onConflictDoNothing()
  }

  if (adminId) {
    await db
      .insert(auditLogs)
      .values([
        {
          id: 'demo-log-1',
          adminId,
          adminName: 'ทีมดูแลระบบ PfoBoard',
          action: 'ตรวจสอบรายงานผู้ใช้งาน',
          detail: 'เปิดตรวจสอบรายงาน @kittipop_art (สแปมหรือหลอกลวง)',
          createdAt: new Date(now - 2 * 24 * hour),
        },
        {
          id: 'demo-log-2',
          adminId,
          adminName: 'ทีมดูแลระบบ PfoBoard',
          action: 'เผยแพร่แบนเนอร์หน้าแรก',
          detail: 'แคมเปญครีเอเตอร์หน้าใหม่',
          createdAt: new Date(now - 4 * 24 * hour),
        },
      ])
      .onConflictDoNothing()
  }
}

export function ensureDemoData(): Promise<void> {
  ensurePromise ??= (async () => {
    await seedDemoUsers()
    const [portfolioCount] = await db.select({ value: count() }).from(portfolios)
    const [serviceCount] = await db.select({ value: count() }).from(services)
    const [jobCount] = await db.select({ value: count() }).from(jobRequests)
    const [notificationCount] = await db.select({ value: count() }).from(notifications)
    const [transactionCount] = await db.select({ value: count() }).from(transactions)
    const [collectionCount] = await db.select({ value: count() }).from(collections)
    const [messageCount] = await db.select({ value: count() }).from(messages)
    const [escrowCount] = await db.select({ value: count() }).from(escrowPayments)
    const [reportCount] = await db.select({ value: count() }).from(reports)
    const [blockCount] = await db.select({ value: count() }).from(userBlocks)
    const [categoryCount] = await db.select({ value: count() }).from(categories)
    const tagRows = await db.select({ id: tags.id, name: tags.name }).from(tags)
    const hasMalformedDemoTags = tagRows.some(
      (row) => row.id.startsWith('demo-tag-') && row.name.includes('•'),
    )
    const [bannerCount] = await db.select({ value: count() }).from(siteBanners)
    const [featuredCount] = await db.select({ value: count() }).from(featuredItems)
    const [auditLogCount] = await db.select({ value: count() }).from(auditLogs)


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

    if (Number(notificationCount?.value ?? 0) === 0 || Number(transactionCount?.value ?? 0) === 0) {
      await seedNotificationsAndTransactions()
    }

    if (Number(collectionCount?.value ?? 0) === 0) {
      await seedCollections()
    }

    await seedWorkspaceContent()

    if (Number(messageCount?.value ?? 0) === 0) {
      await seedMessages()
    }

    if (Number(escrowCount?.value ?? 0) === 0) {
      await seedEscrowPayments()
    }

    if (Number(reportCount?.value ?? 0) === 0 || Number(blockCount?.value ?? 0) === 0) {
      await seedReportsAndBlocks()
    }

    if (
      Number(categoryCount?.value ?? 0) === 0 ||
      tagRows.length === 0 ||
      hasMalformedDemoTags ||
      Number(bannerCount?.value ?? 0) === 0 ||
      Number(featuredCount?.value ?? 0) === 0 ||
      Number(auditLogCount?.value ?? 0) === 0
    ) {
      await seedAdminContent()
    }
  })().catch((error: unknown) => {
    ensurePromise = null
    throw error
  })

  return ensurePromise
}