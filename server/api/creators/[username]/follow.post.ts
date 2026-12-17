import { randomUUID } from 'node:crypto'
import { and, count, eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import type { FollowToggleResponse } from '#shared/types/creator'
import { db } from '../../../database/client'
import { follows, users } from '../../../database/schema'
import { requireUser } from '../../../utils/session'

export default defineEventHandler(async (event): Promise<FollowToggleResponse> => {
  const viewer = await requireUser(event)
  const username = getRouterParam(event, 'username')

  if (!username) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบชื่อผู้ใช้ครีเอเตอร์' })
  }

  const [target] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.username, username), eq(users.role, 'creator')))
    .limit(1)

  if (!target) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบครีเอเตอร์รายนี้' })
  }

  if (target.id === viewer.id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่สามารถติดตามตัวเองได้' })
  }

  const [existing] = await db
    .select({ id: follows.id })
    .from(follows)
    .where(and(eq(follows.followerId, viewer.id), eq(follows.followingId, target.id)))
    .limit(1)

  if (existing) {
    await db.delete(follows).where(eq(follows.id, existing.id))
  } else {
    await db.insert(follows).values({
      id: randomUUID(),
      followerId: viewer.id,
      followingId: target.id,
    })
  }

  const [followerRow] = await db
    .select({ value: count() })
    .from(follows)
    .where(eq(follows.followingId, target.id))

  return {
    following: !existing,
    followerCount: Number(followerRow?.value ?? 0),
  }
})
