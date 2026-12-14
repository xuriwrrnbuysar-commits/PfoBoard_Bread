import { eq } from 'drizzle-orm'
import { createError } from 'h3'
import type { EditableProfileResponse } from '#shared/types/profile'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import { creatorProfiles, users } from '../../database/schema'
import { requireUser } from '../../utils/session'

export default defineEventHandler(async (event): Promise<EditableProfileResponse> => {
  await ensureDemoData()

  const user = await requireUser(event)

  const [account] = await db.select().from(users).where(eq(users.id, user.id)).limit(1)

  if (!account) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบบัญชีผู้ใช้นี้' })
  }

  const [creator] = await db
    .select()
    .from(creatorProfiles)
    .where(eq(creatorProfiles.userId, user.id))
    .limit(1)

  return {
    profile: {
      username: account.username,
      email: account.email,
      role: account.role,
      displayName: account.displayName,
      avatarUrl: account.avatarUrl,
      bio: account.bio,
      specialties: creator?.specialties ?? '',
      available: creator?.available ?? true,
      startingPrice: creator?.startingPrice ?? 0,
      responseTime: creator?.responseTime ?? 'ตอบกลับใน 1 ชม.',
      joinedAt: account.createdAt.toISOString(),
    },
  }
})
