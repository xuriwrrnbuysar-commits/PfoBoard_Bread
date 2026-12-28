import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { createError } from 'h3'
import { z } from 'zod'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import {
  categories,
  portfolios,
  servicePackages,
  services,
  uploads,
} from '../../database/schema'
import { buildServicePackages } from '../../utils/service-packages'
import { requireUser } from '../../utils/session'
import { readBodyOrThrow } from '../../utils/validation'

const UPLOAD_URL_RE =
  /^\/api\/uploads\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i

const createPortfolioSchema = z.object({
  title: z
    .string({ error: 'กรุณากรอกชื่อผลงาน' })
    .trim()
    .min(3, 'ชื่อผลงานต้องมีอย่างน้อย 3 ตัวอักษร')
    .max(120, 'ชื่อผลงานต้องไม่เกิน 120 ตัวอักษร'),
  category: z
    .string({ error: 'กรุณาเลือกหมวดหมู่บริการ' })
    .trim()
    .min(1, 'กรุณาเลือกหมวดหมู่บริการ')
    .max(60, 'รหัสหมวดหมู่ไม่ถูกต้อง'),
  description: z
    .string({ error: 'กรุณากรอกรายละเอียดผลงาน' })
    .trim()
    .min(10, 'รายละเอียดต้องมีอย่างน้อย 10 ตัวอักษร')
    .max(2000, 'รายละเอียดต้องไม่เกิน 2000 ตัวอักษร'),
  tags: z
    .string({ error: 'กรุณากรอกแท็กสไตล์งาน' })
    .trim()
    .min(1, 'กรุณากรอกแท็กสไตล์งานอย่างน้อย 1 แท็ก')
    .max(160, 'แท็กยาวเกินไป'),
  coverImage: z
    .string({ error: 'กรุณาเลือกภาพผลงาน' })
    .trim()
    .min(1, 'กรุณาเลือกภาพผลงาน')
    .max(500, 'ที่อยู่ภาพยาวเกินไป')
    .refine(
      (value) =>
        value.startsWith('/images/') ||
        UPLOAD_URL_RE.test(value) ||
        /^https?:\/\//.test(value),
      'รูปภาพต้องเป็นไฟล์ในระบบหรือลิงก์ที่ถูกต้อง',
    ),
  startingPrice: z.coerce
    .number({ error: 'กรุณากรอกราคาเริ่มต้น' })
    .int('ราคาต้องเป็นจำนวนเต็ม')
    .min(100, 'ราคาเริ่มต้นต้องอย่างน้อย 100 บาท')
    .max(1000000, 'ราคาเริ่มต้นต้องไม่เกิน 1,000,000 บาท'),
  published: z.boolean().optional().default(true),
})

export default defineEventHandler(async (event) => {
  await ensureDemoData()

  const user = await requireUser(event)

  if (user.role !== 'creator') {
    throw createError({
      statusCode: 403,
      statusMessage: 'เฉพาะบัญชีครีเอเตอร์เท่านั้นที่สร้างผลงานและบริการได้',
    })
  }

  const body = await readBodyOrThrow(event, createPortfolioSchema)

  const [category] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.id, body.category), eq(categories.active, true)))
    .limit(1)

  if (!category) {
    throw createError({
      statusCode: 422,
      statusMessage: 'กรุณาเลือกหมวดหมู่บริการที่เปิดใช้งาน',
    })
  }

  const uploadedMatch = UPLOAD_URL_RE.exec(body.coverImage)
  if (uploadedMatch) {
    const [upload] = await db
      .select({ id: uploads.id })
      .from(uploads)
      .where(and(eq(uploads.id, uploadedMatch[1]!), eq(uploads.ownerId, user.id)))
      .limit(1)

    if (!upload) {
      throw createError({
        statusCode: 422,
        statusMessage: 'ไม่พบไฟล์ภาพที่อัปโหลด กรุณาอัปโหลดภาพใหม่อีกครั้ง',
      })
    }
  }

  const id = randomUUID()
  const isActive = body.published

  db.transaction((tx) => {
    tx.insert(portfolios).values({
      id,
      creatorId: user.id,
      title: body.title,
      category: body.category,
      tags: body.tags,
      description: body.description,
      coverImage: body.coverImage,
      images: JSON.stringify([body.coverImage]),
      tools: JSON.stringify([]),
      processSteps: JSON.stringify([]),
      startingPrice: body.startingPrice,
      likes: 0,
      views: 0,
      status: 'available',
      isActive,
    }).run()

    tx.insert(services).values({
      id,
      creatorId: user.id,
      portfolioId: id,
      title: body.title,
      category: body.category,
      description: body.description,
      coverImage: body.coverImage,
      images: JSON.stringify([body.coverImage]),
      rating: 0,
      reviewCount: 0,
      status: 'available',
      isActive,
    }).run()

    for (const plan of buildServicePackages(body.startingPrice, body.category)) {
      tx.insert(servicePackages).values({
        id: `${id}-${plan.key}`,
        serviceId: id,
        name: plan.name,
        price: plan.price,
        description: plan.description,
        deliverables: JSON.stringify(plan.deliverables),
        revisions: plan.revisions,
        deliveryDays: plan.deliveryDays,
        recommended: plan.recommended,
        sortOrder: plan.sortOrder,
      }).run()
    }
  })

  return { id, published: isActive }
})
