import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { createError } from 'h3'
import { z } from 'zod'
import type { BlockCreateResponse } from '#shared/types/report'
import { db } from '../../../database/client'
import { users, userBlocks } from '../../../database/schema'
import { requireUser } from '../../../utils/session'
import { readBodyOrThrow } from '../../../utils/validation'

const bodySchema = z.object({
  username: z
    .string({ error: 'กรุณากรอกชื่อผู้ใช้งาน' })
    .trim()
    .min(1, 'กรุณากรอกชื่อผู้ใช้งาน')
    .max(60, 'ชื่อผู้ใช้งานไม่ถูกต้อง')
    .transform((value) => value.replace(/^@/, '').toLowerCase()),
})

export default defineEventHandler(async (event): Promise<BlockCreateResponse> => {
  const user = await requireUser(event)
  const body = await readBodyOrThrow(event, bodySchema)

  const [target] = await db
    .select({ id: users.id, username: users.username })
    .from(users)
    .where(eq(users.username, body.username))
    .limit(1)

  if (!target) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบผู้ใช้งานนี้ในระบบ' })
  }

  if (target.id === user.id) {
    throw createError({ statusCode: 409, statusMessage: 'ไม่สามารถบล็อกบัญชีของตัวเองได้' })
  }

  await db
    .insert(userBlocks)
    .values({
      id: randomUUID(),
      blockerId: user.id,
      blockedUserId: target.id,
    })
    .onConflictDoNothing()

  const [row] = await db
    .select({ id: userBlocks.id })
    .from(userBlocks)
    .where(and(eq(userBlocks.blockerId, user.id), eq(userBlocks.blockedUserId, target.id)))
    .limit(1)

  return { id: row?.id ?? '', username: target.username }
})
