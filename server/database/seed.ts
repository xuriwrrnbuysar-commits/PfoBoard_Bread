import { randomUUID } from 'node:crypto'
import { count, eq } from 'drizzle-orm'
import { db } from './client'
import { creatorProfiles, portfolios, users, type NewPortfolioRow } from './schema'
import { hashPassword } from '../utils/password'

interface DemoAccount {
  email: string
  username: string
  password: string
  role: 'creator' | 'client'
  displayName: string
  bio: string
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: 'demo@pfoboard.th',
    username: 'demo_creator',
    password: 'demo1234',
    role: 'creator',
    displayName: 'พิมพ์ชนก สตูดิโอ',
    bio: 'ออกแบบแบรนด์และบรรจุภัณฑ์สำหรับสินค้ารักษ์โลก',
  },
  {
    email: 'client@pfoboard.th',
    username: 'demo_client',
    password: 'client1234',
    role: 'client',
    displayName: 'คุณลูกค้าใจดี',
    bio: 'กำลังมองหาครีเอเตอร์สำหรับแบรนด์กาแฟ specialty',
  },
  {
    email: 'kittipop@pfoboard.th',
    username: 'kittipop_art',
    password: 'demo1234',
    role: 'creator',
    displayName: 'กิตติภพ อาร์ตเวิร์ก',
    bio: 'ภาพประกอบบรรณาธิการและงานไทโปกราฟีไทยร่วมสมัย',
  },
  {
    email: 'thanapat@pfoboard.th',
    username: 'thanapat_design',
    password: 'demo1234',
    role: 'creator',
    displayName: 'ธนภัทร ดีไซน์',
    bio: 'ออกแบบ UI/UX และเว็บไซต์ที่เน้นประสบการณ์ใช้งานจริง',
  },
  {
    email: 'nattawut@pfoboard.th',
    username: 'nattawut_craft',
    password: 'demo1234',
    role: 'creator',
    displayName: 'ณัฐวุฒิ คราฟต์',
    bio: 'ถ่ายภาพสินค้าและกำกับศิลป์โทนธรรมชาติ',
  },
]

interface DemoCreatorProfile {
  email: string
  specialties: string
  rating: number
  completedJobs: number
  responseTime: string
  startingPrice: number
  available: boolean
}

const DEMO_CREATOR_PROFILES: DemoCreatorProfile[] = [
  {
    email: 'demo@pfoboard.th',
    specialties: 'Branding • Packaging',
    rating: 4.9,
    completedJobs: 38,
    responseTime: 'ตอบกลับใน 1 ชม.',
    startingPrice: 3500,
    available: true,
  },
  {
    email: 'kittipop@pfoboard.th',
    specialties: 'Illustration • Type',
    rating: 4.8,
    completedJobs: 52,
    responseTime: 'ตอบกลับใน 2 ชม.',
    startingPrice: 2500,
    available: true,
  },
  {
    email: 'thanapat@pfoboard.th',
    specialties: 'UI/UX • Web Design',
    rating: 4.9,
    completedJobs: 41,
    responseTime: 'ตอบกลับใน 3 ชม.',
    startingPrice: 6000,
    available: true,
  },
  {
    email: 'nattawut@pfoboard.th',
    specialties: 'Product Photo • Art',
    rating: 4.7,
    completedJobs: 27,
    responseTime: 'ตอบกลับใน 1 ชม.',
    startingPrice: 4200,
    available: false,
  },
]

type DemoPortfolio = Omit<NewPortfolioRow, 'creatorId' | 'createdAt'> & {
  creatorEmail: string
  publishedAt: Date
}

const brandSteps = [
  { title: '1. วางอารมณ์ภาพและสเก็ตช์', detail: 'สำรวจคู่สีดินเผาและลายเส้นใบกาแฟ' },
  { title: '2. ออกแบบตัวอักษรและโลโก้', detail: 'จับคู่ฟอนต์ไทยหัวตัดกับตัวเลขโมโน' },
  { title: '3. Print Mockup', detail: 'ทดสอบพิมพ์จริงบนกระดาษคราฟต์ 250 แกรม' },
]

const DEMO_PORTFOLIOS: DemoPortfolio[] = [
  {
    id: 'brand-coffee',
    creatorEmail: 'demo@pfoboard.th',
    title: 'แบรนด์ร้านกาแฟคั่วอ่อน',
    category: 'branding',
    tags: 'Branding • Packaging',
    description:
      'โปรเจกต์ออกแบบอัตลักษณ์แบรนด์และบรรจุภัณฑ์สำหรับโรงคั่วกาแฟออร์แกนิกในจังหวัดเชียงใหม่ เน้นโทนสีเอิร์ธโทนอบอุ่น วัสดุกระดาษรีไซเคิล และตัวอักษรที่อ่านง่ายสบายตา',
    coverImage: '/images/work-brand-coffee.svg',
    images: JSON.stringify([
      '/images/work-brand-coffee.svg',
      '/images/work-bakery.svg',
      '/images/work-tea.svg',
      '/images/work-typography.svg',
    ]),
    tools: JSON.stringify(['Adobe Illustrator', 'Figma', 'เอิร์ธโทน', 'บรรจุภัณฑ์รักษ์โลก']),
    processSteps: JSON.stringify(brandSteps),
    startingPrice: 4500,
    likes: 148,
    views: 2410,
    status: 'available',
    publishedAt: new Date('2026-11-18T09:00:00+07:00'),
  },
  {
    id: 'slow-life-illustration',
    creatorEmail: 'kittipop@pfoboard.th',
    title: 'ภาพประกอบชุดวิถีสโลว์ไลฟ์',
    category: 'illustration',
    tags: 'Illustration • Editorial',
    description:
      'ชุดภาพประกอบสำหรับคอลัมน์ไลฟ์สไตล์ว่าด้วยการช้าลงและธรรมชาติ ใช้เส้นสายนุ่มนวลพร้อมพื้นผิวสีน้ำที่อบอุ่น เหมาะกับนิตยสารและสื่อออนไลน์',
    coverImage: '/images/work-illustration.svg',
    images: JSON.stringify([
      '/images/work-illustration.svg',
      '/images/work-typography.svg',
      '/images/work-bakery.svg',
      '/images/work-fashion.svg',
    ]),
    tools: JSON.stringify(['Procreate', 'Photoshop', 'Color pencil', 'Editorial']),
    processSteps: JSON.stringify([
      { title: '1. รวบรวมอารมณ์ภาพ', detail: 'ศึกษาบรรยากาศชนบทและโทนสีธรรมชาติ' },
      { title: '2. ร่างเส้นและลงสี', detail: 'ใช้พู่กันดิจิทัลเลียนแบบสีน้ำ' },
      { title: '3. ปรับองค์ประกอบ', detail: 'จัดวางภาพให้เข้ากับหน้ากระดาษนิตยสาร' },
    ]),
    startingPrice: 2500,
    likes: 214,
    views: 3180,
    status: 'available',
    publishedAt: new Date('2026-11-27T10:00:00+07:00'),
  },
  {
    id: 'nature-stay-app',
    creatorEmail: 'thanapat@pfoboard.th',
    title: 'แอปจองที่พักโทนไม้ธรรมชาติ',
    category: 'uiux',
    tags: 'UI/UX • Mobile App',
    description:
      'ออกแบบประสบการณ์การจองที่พักแบบครบวงจร ตั้งแต่วันแรกจนถึงการเช็กอิน ด้วยอินเทอร์เฟซโทนไม้ธรรมชาติที่เรียบง่ายและเข้าถึงง่ายสำหรับทุกวัย',
    coverImage: '/images/work-app.svg',
    images: JSON.stringify([
      '/images/work-app.svg',
      '/images/work-brand-coffee.svg',
      '/images/work-illustration.svg',
      '/images/work-fashion.svg',
    ]),
    tools: JSON.stringify(['Figma', 'Design System', 'Prototype', 'User Research']),
    processSteps: JSON.stringify([
      { title: '1. สัมภาษณ์ผู้ใช้', detail: 'เก็บปัญหาจากการจองที่พักจริง' },
      { title: '2. ออกแบบ Wireframe', detail: 'วางลำดับขั้นตอนการจองให้สั้นที่สุด' },
      { title: '3. ทดสอบ Prototype', detail: 'ทดสอบกับผู้ใช้ 5 คนและปรับแก้' },
    ]),
    startingPrice: 6000,
    likes: 96,
    views: 1740,
    status: 'available',
    publishedAt: new Date('2026-11-19T14:00:00+07:00'),
  },
  {
    id: 'organic-tea',
    creatorEmail: 'demo@pfoboard.th',
    title: 'บรรจุภัณฑ์ใบชาออร์แกนิก',
    category: 'packaging',
    tags: 'Packaging • Print',
    description:
      'ออกแบบกล่องและซองใบชาออร์แกนิกสำหรับแบรนด์ท้องถิ่น ด้วยโครงสร้างที่เปิดใช้ง่ายและวัสดุย่อยสลายได้ พร้อมงานพิมพ์ที่สื่อถึงแหล่งปลูกบนดอย',
    coverImage: '/images/work-tea.svg',
    images: JSON.stringify([
      '/images/work-tea.svg',
      '/images/work-bakery.svg',
      '/images/work-brand-coffee.svg',
      '/images/work-typography.svg',
    ]),
    tools: JSON.stringify(['Illustrator', 'Die-cut', 'Paper Craft', 'Print Production']),
    processSteps: JSON.stringify([
      { title: '1. วิเคราะห์โครงสร้าง', detail: 'ทดลองพับกล่องและซองหลายรูปแบบ' },
      { title: '2. ออกแบบกราฟิก', detail: 'ใช้ลายเส้นภูเขากับตราประทับแบรนด์' },
      { title: '3. ทดสอบพิมพ์', detail: 'ตรวจสีบนกระดาษคราฟต์ก่อนผลิตจริง' },
    ]),
    startingPrice: 3200,
    likes: 182,
    views: 2650,
    status: 'available',
    publishedAt: new Date('2026-11-25T11:00:00+07:00'),
  },
  {
    id: 'ceramics-photo',
    creatorEmail: 'nattawut@pfoboard.th',
    title: 'ภาพถ่ายเซรามิกแฮนด์เมด',
    category: 'photo',
    tags: 'Photography • Product',
    description:
      'ชุดภาพถ่ายสินค้าเซรามิกแฮนด์เมดสำหรับร้านค้าออนไลน์ จัดแสงนุ่มและจัดองค์ประกอบให้เห็นพื้นผิวของดินเผาอย่างชัดเจน',
    coverImage: '/images/work-ceramics.svg',
    images: JSON.stringify([
      '/images/work-ceramics.svg',
      '/images/work-fashion.svg',
      '/images/work-tea.svg',
      '/images/work-bakery.svg',
    ]),
    tools: JSON.stringify(['Sony A7', 'Capture One', 'Retouch', 'Studio Light']),
    processSteps: JSON.stringify([
      { title: '1. จัดฉากและแสง', detail: 'เลือกฉากหลังโทนดินและแสงธรรมชาติ' },
      { title: '2. ถ่ายภาพหลายมุม', detail: 'เก็บทั้ง Packshot และ Lifestyle' },
      { title: '3. รีทัช', detail: 'ปรับสีให้ตรงกับสินค้าจริง' },
    ]),
    startingPrice: 4200,
    likes: 129,
    views: 1980,
    status: 'full',
    publishedAt: new Date('2026-11-12T16:00:00+07:00'),
  },
  {
    id: 'thai-typography',
    creatorEmail: 'kittipop@pfoboard.th',
    title: 'โปสเตอร์ไทโปกราฟีไทยร่วมสมัย',
    category: 'typography',
    tags: 'Typography • Poster',
    description:
      'ชุดโปสเตอร์ทดลองรูปทรงตัวอักษรไทย ผสมจังหวะของหัวตัดและเส้นโค้งร่วมสมัย เพื่อสื่อสารวัฒนธรรมไทยในมุมมองใหม่',
    coverImage: '/images/work-typography.svg',
    images: JSON.stringify([
      '/images/work-typography.svg',
      '/images/work-illustration.svg',
      '/images/work-brand-coffee.svg',
      '/images/work-app.svg',
    ]),
    tools: JSON.stringify(['Glyphs', 'Illustrator', 'Risograph', 'Type Design']),
    processSteps: JSON.stringify([
      { title: '1. ศึกษาอักษรไทย', detail: 'วิเคราะห์โครงสร้างหัวตัดและหัวกลม' },
      { title: '2. ทดลองจัดองค์ประกอบ', detail: 'จัดวางตัวอักษรให้เกิดจังหวะใหม่' },
      { title: '3. พิมพ์ทดสอบ', detail: 'พิมพ์ริโซกราฟ 2 สีเพื่อทดสอบน้ำหนัก' },
    ]),
    startingPrice: 2800,
    likes: 175,
    views: 2210,
    status: 'available',
    publishedAt: new Date('2026-11-28T13:00:00+07:00'),
  },
  {
    id: 'bakery-rebrand',
    creatorEmail: 'thanapat@pfoboard.th',
    title: 'รีแบรนด์ร้านเบเกอรี่โฮมเมด',
    category: 'branding',
    tags: 'Branding • Menu Design',
    description:
      'รีแบรนด์ร้านเบเกอรี่โฮมเมดให้ดูอบอุ่นและทันสมัยขึ้น พร้อมออกแบบเมนู ป้ายหน้าร้าน และชุดสื่อออนไลน์ที่ใช้งานได้จริง',
    coverImage: '/images/work-bakery.svg',
    images: JSON.stringify([
      '/images/work-bakery.svg',
      '/images/work-brand-coffee.svg',
      '/images/work-tea.svg',
      '/images/work-ceramics.svg',
    ]),
    tools: JSON.stringify(['Figma', 'Illustrator', 'Brand Guideline', 'Mockup']),
    processSteps: JSON.stringify([
      { title: '1. วางตำแหน่งแบรนด์', detail: 'กำหนดบุคลิกและกลุ่มลูกค้าเป้าหมาย' },
      { title: '2. ออกแบบอัตลักษณ์', detail: 'สร้างโลโก้และระบบสีใหม่' },
      { title: '3. สื่อสารหน้าร้าน', detail: 'ออกแบบเมนูและป้ายให้เข้ากัน' },
    ]),
    startingPrice: 3500,
    likes: 163,
    views: 2040,
    status: 'available',
    publishedAt: new Date('2026-11-26T09:30:00+07:00'),
  },
  {
    id: 'linen-lookbook',
    creatorEmail: 'nattawut@pfoboard.th',
    title: 'ลุคบุ๊กแฟชั่นผ้าลินินธรรมชาติ',
    category: 'photo',
    tags: 'Art Direction • Photo',
    description:
      'ลุคบุ๊กสำหรับคอลเลกชันผ้าลินินธรรมชาติ ถ่ายทอดความเบาสบายด้วยแสงธรรมชาติและการจัดวางที่เรียบง่ายแต่มีรายละเอียด',
    coverImage: '/images/work-fashion.svg',
    images: JSON.stringify([
      '/images/work-fashion.svg',
      '/images/work-ceramics.svg',
      '/images/work-illustration.svg',
      '/images/work-typography.svg',
    ]),
    tools: JSON.stringify(['Art Direction', 'Natural Light', 'Capture One', 'Styling']),
    processSteps: JSON.stringify([
      { title: '1. กำหนดมู้ดบอร์ด', detail: 'รวมโทนสีธรรมชาติและท่าทางสบายๆ' },
      { title: '2. ถ่ายภาพนอกสถานที่', detail: 'ใช้แสงช่วงเช้าและฉากหลังเรียบ' },
      { title: '3. คัดเลือกและรีทัช', detail: 'คัดภาพเล่าเรื่องตามลำดับลุค' },
    ]),
    startingPrice: 5000,
    likes: 112,
    views: 1560,
    status: 'available',
    publishedAt: new Date('2026-11-21T08:00:00+07:00'),
  },
]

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

async function findUserIdByEmail(email: string): Promise<string | null> {
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1)
  return row?.id ?? null
}

/** Insert creator stats for demo creators that do not have a profile yet. */
export async function seedCreatorProfiles(): Promise<number> {
  let created = 0

  for (const profile of DEMO_CREATOR_PROFILES) {
    const userId = await findUserIdByEmail(profile.email)
    if (!userId) continue

    const result = await db
      .insert(creatorProfiles)
      .values({
        userId,
        specialties: profile.specialties,
        rating: profile.rating,
        completedJobs: profile.completedJobs,
        responseTime: profile.responseTime,
        startingPrice: profile.startingPrice,
        available: profile.available,
      })
      .onConflictDoNothing()
      .returning({ userId: creatorProfiles.userId })

    created += result.length
  }

  return created
}

/** Insert demo portfolios that do not exist yet. Requires demo creators. */
export async function seedPortfolios(): Promise<number> {
  let created = 0

  for (const item of DEMO_PORTFOLIOS) {
    const creatorId = await findUserIdByEmail(item.creatorEmail)
    if (!creatorId) continue

    const { creatorEmail: _creatorEmail, ...values } = item
    const result = await db
      .insert(portfolios)
      .values({ ...values, creatorId })
      .onConflictDoNothing()
      .returning({ id: portfolios.id })

    created += result.length
  }

  return created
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

    if (Number(userCount?.value ?? 0) === 0) {
      await seedDemoUsers()
    }

    if (Number(portfolioCount?.value ?? 0) === 0) {
      await seedCreatorProfiles()
      await seedPortfolios()
    }
  })().catch((error: unknown) => {
    ensurePromise = null
    throw error
  })

  return ensurePromise
}
