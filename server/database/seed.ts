import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { db } from './client'
import { services, users, type NewServiceRow } from './schema'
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
    email: 'thanakorn@pfoboard.th',
    username: 'thanakorn_design',
    password: 'demo1234',
    role: 'creator',
    displayName: 'ธนกร ดีไซน์',
    bio: 'ออกแบบโลโก้และ Brand Identity ครบชุด',
  },
  {
    email: 'peerapat@pfoboard.th',
    username: 'peerapat_dev',
    password: 'demo1234',
    role: 'creator',
    displayName: 'พีรพัฒน์ Dev',
    bio: 'พัฒนาเว็บไซต์ Nuxt และเว็บแอปพลิเคชัน',
  },
  {
    email: 'kanyarat@pfoboard.th',
    username: 'kanyarat_studio',
    password: 'demo1234',
    role: 'creator',
    displayName: 'กัญญารัตน์ Studio',
    bio: 'ออกแบบฉลากและบรรจุภัณฑ์พร้อมไฟล์โรงพิมพ์',
  },
  {
    email: 'wichai@pfoboard.th',
    username: 'wichai_photo',
    password: 'demo1234',
    role: 'creator',
    displayName: 'วิชญ์ Photo',
    bio: 'ถ่ายภาพสินค้า Lifestyle และ Packshot',
  },
]

interface DemoService {
  id: string
  creatorEmail: string
  title: string
  category: string
  price: number
  rating: number
  reviewCount: number
  badge: NewServiceRow['badge']
  imageUrl: string
}

const DEMO_SERVICES: DemoService[] = [
  {
    id: 'svc-brand-identity',
    creatorEmail: 'thanakorn@pfoboard.th',
    title: 'ออกแบบโลโก้และ Brand Identity ครบชุดพร้อมไฟล์ AI และคู่มือสี',
    category: 'branding',
    price: 2500,
    rating: 4.9,
    reviewCount: 128,
    badge: 'pro',
    imageUrl: '/images/work-brand-coffee.svg',
  },
  {
    id: 'svc-nuxt-website',
    creatorEmail: 'peerapat@pfoboard.th',
    title: 'พัฒนาเว็บไซต์ Nuxt 3 + Tailwind CSS รองรับ SEO และ Responsive เต็มรูปแบบ',
    category: 'uiux',
    price: 8900,
    rating: 5,
    reviewCount: 84,
    badge: 'verified',
    imageUrl: '/images/work-app.svg',
  },
  {
    id: 'svc-packaging-label',
    creatorEmail: 'kanyarat@pfoboard.th',
    title: 'ออกแบบฉลากสินค้าและกล่องบรรจุภัณฑ์ พร้อมไฟล์ส่งโรงพิมพ์ Die-cut',
    category: 'packaging',
    price: 3200,
    rating: 4.8,
    reviewCount: 215,
    badge: 'pro',
    imageUrl: '/images/work-tea.svg',
  },
  {
    id: 'svc-product-photo',
    creatorEmail: 'wichai@pfoboard.th',
    title: 'ถ่ายภาพสินค้า Lifestyle & Packshot สำหรับ Shopee / Lazada พร้อมรีทัช',
    category: 'photo',
    price: 1800,
    rating: 4.9,
    reviewCount: 63,
    badge: 'verified',
    imageUrl: '/images/work-ceramics.svg',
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

/** Insert the demo services that do not exist yet. Requires the demo creators. */
export async function seedDemoServices(): Promise<number> {
  let created = 0

  for (const item of DEMO_SERVICES) {
    const [creator] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, item.creatorEmail))
      .limit(1)

    if (!creator) continue

    const result = await db
      .insert(services)
      .values({
        id: item.id,
        creatorId: creator.id,
        title: item.title,
        category: item.category,
        price: item.price,
        rating: item.rating,
        reviewCount: item.reviewCount,
        badge: item.badge,
        imageUrl: item.imageUrl,
      })
      .onConflictDoNothing()
      .returning({ id: services.id })

    created += result.length
  }

  return created
}
