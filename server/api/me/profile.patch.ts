import { eq } from 'drizzle-orm'
import { createError } from 'h3'
import { z } from 'zod'
import { db } from '../../database/client'
import { creatorProfiles, users } from '../../database/schema'
import { requireUser } from '../../utils/session'
import { readBodyOrThrow } from '../../utils/validation'

const profileSchema = z.object({
  displayName: z
    .string({ error: 'กรุณากรอกชื่อที่แสดง' })
    .trim()
    .min(2, 'ชื่อที่แสดงต้องมีอย่างน้อย 2 ตัวอักษร')
    .max(60, 'ชื่อที่แสดงต้องไม่เกิน 60 ตัวอักษร'),
  bio: z
    .string()
    .trim()
    .max(500, 'แนะนำตัวต้องไม่เกิน 500 ตัวอักษร')
    .optional()
    .default(''),
  avatarUrl: z
    .string()
    .trim()
    .max(500, 'ที่อยู่รูปโปรไฟล์ยาวเกินไป')
    .optional()
    .default('')
    .refine(
      (value) =>
        value === '' || value.startsWith('/images/') || /^https?:\/\//.test(value),
      'รูปโปรไฟล์ต้องเป็นไฟล์ในระบบหรือลิงก์ที่ถูกต้อง',
    ),
  specialties: z
    .string()
    .trim()
    .max(200, 'ทักษะต้องไม่เกิน 200 ตัวอักษร')
    .optional()
    .default(''),
  available: z.boolean().optional().default(true),
  startingPrice: z.coerce
    .number()
    .int('ราคาต้องเป็นจำนวนเต็ม')
    .min(0, 'ราคาต้องไม่ติดลบ')
    .max(1000000, 'ราคาต้องไม่เกิน 1,000,000 บาท')
    .optional()
    .default(0),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const body = await readBodyOrThrow(event, profileSchema)

  if (user.role !== 'creator') {
    body.specialties = ''
    body.available = true
    body.startingPrice = 0
  }

  if (!body.displayName) {
    throw createError({ statusCode: 422, statusMessage: 'กรุณากรอกชื่อที่แสดง' })
  }

  db.transaction((tx) => {
    tx.update(users)
      .set({
        displayName: body.displayName,
        bio: body.bio || null,
        avatarUrl: body.avatarUrl || null,
      })
      .where(eq(users.id, user.id))
      .run()

    if (user.role === 'creator') {
      tx.insert(creatorProfiles)
        .values({
          userId: user.id,
          specialties: body.specialties || 'ครีเอเตอร์ PfoBoard',
          rating: 0,
          completedJobs: 0,
          responseTime: 'ตอบกลับใน 1 ชม.',
          startingPrice: body.startingPrice,
          available: body.available,
        })
        .onConflictDoUpdate({
          target: creatorProfiles.userId,
          set: {
            specialties: body.specialties || 'ครีเอเตอร์ PfoBoard',
            startingPrice: body.startingPrice,
            available: body.available,
          },
        })
        .run()
    }
  })

  return { updated: true }
})
