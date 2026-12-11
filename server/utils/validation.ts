import { createError, readBody } from 'h3'
import type { H3Event } from 'h3'
import { z } from 'zod'

export const loginSchema = z.object({
  identifier: z
    .string({ error: 'กรุณากรอกอีเมลหรือชื่อผู้ใช้' })
    .trim()
    .min(1, 'กรุณากรอกอีเมลหรือชื่อผู้ใช้')
    .max(254, 'ข้อมูลยาวเกินไป'),
  password: z
    .string({ error: 'กรุณากรอกรหัสผ่าน' })
    .min(1, 'กรุณากรอกรหัสผ่าน')
    .max(128, 'รหัสผ่านยาวเกินไป'),
  remember: z.boolean().optional().default(false),
})

export const registerSchema = z.object({
  username: z
    .string({ error: 'กรุณากรอกชื่อผู้ใช้' })
    .trim()
    .min(3, 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร')
    .max(20, 'ชื่อผู้ใช้ต้องไม่เกิน 20 ตัวอักษร')
    .regex(/^[a-zA-Z0-9_]+$/, 'ชื่อผู้ใช้ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข และ _')
    .transform((value) => value.toLowerCase()),
  email: z
    .email('รูปแบบอีเมลไม่ถูกต้อง')
    .max(254, 'อีเมลยาวเกินไป')
    .transform((value) => value.toLowerCase()),
  password: z
    .string({ error: 'กรุณากรอกรหัสผ่าน' })
    .min(8, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร')
    .max(128, 'รหัสผ่านยาวเกินไป'),
  role: z.enum(['creator', 'client'], { error: 'กรุณาเลือกบทบาทของคุณ' }),
  acceptTerms: z.literal(true, { error: 'กรุณายอมรับเงื่อนไขการใช้งานและนโยบาย PDPA' }),
})

/** Parse and validate a JSON body, throwing a localized 422 on failure. */
export async function readBodyOrThrow<T extends z.ZodType>(
  event: H3Event,
  schema: T,
): Promise<z.output<T>> {
  const body = await readBody(event).catch(() => null)
  const result = schema.safeParse(body)

  if (!result.success) {
    throw createError({
      statusCode: 422,
      statusMessage: result.error.issues[0]?.message ?? 'ข้อมูลที่ส่งมาไม่ถูกต้อง',
    })
  }

  return result.data
}
