import { eq } from 'drizzle-orm'
import { z } from 'zod'
import type { PayoutAccount } from '#shared/types/settings'
import { db } from '../../database/client'
import { payoutAccounts } from '../../database/schema'
import { requireUser } from '../../utils/session'
import { readBodyOrThrow } from '../../utils/validation'

const payoutSchema = z.object({
  bankName: z
    .string({ error: 'กรุณากรอกชื่อธนาคาร' })
    .trim()
    .min(2, 'กรุณากรอกชื่อธนาคารอย่างน้อย 2 ตัวอักษร')
    .max(80, 'ชื่อธนาคารต้องไม่เกิน 80 ตัวอักษร'),
  accountNumber: z
    .string({ error: 'กรุณากรอกเลขที่บัญชี' })
    .trim()
    .transform((value) => value.replace(/[\s-]/g, ''))
    .refine((value) => /^\d{10,15}$/.test(value), 'เลขที่บัญชีต้องเป็นตัวเลข 10–15 หลัก'),
  accountName: z
    .string({ error: 'กรุณากรอกชื่อบัญชี' })
    .trim()
    .min(2, 'กรุณากรอกชื่อบัญชีอย่างน้อย 2 ตัวอักษร')
    .max(100, 'ชื่อบัญชีต้องไม่เกิน 100 ตัวอักษร'),
})

export default defineEventHandler(async (event): Promise<{ payoutAccount: PayoutAccount }> => {
  const user = await requireUser(event)
  const body = await readBodyOrThrow(event, payoutSchema)
  const now = new Date()

  await db
    .insert(payoutAccounts)
    .values({
      userId: user.id,
      bankName: body.bankName,
      accountNumber: body.accountNumber,
      accountName: body.accountName,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: payoutAccounts.userId,
      set: {
        bankName: body.bankName,
        accountNumber: body.accountNumber,
        accountName: body.accountName,
        updatedAt: now,
      },
    })

  const [saved] = await db
    .select({
      bankName: payoutAccounts.bankName,
      accountNumber: payoutAccounts.accountNumber,
      accountName: payoutAccounts.accountName,
      updatedAt: payoutAccounts.updatedAt,
    })
    .from(payoutAccounts)
    .where(eq(payoutAccounts.userId, user.id))
    .limit(1)

  return {
    payoutAccount: {
      bankName: saved?.bankName ?? body.bankName,
      accountNumber: saved?.accountNumber ?? body.accountNumber,
      accountName: saved?.accountName ?? body.accountName,
      updatedAt: (saved?.updatedAt ?? now).toISOString(),
    },
  }
})
