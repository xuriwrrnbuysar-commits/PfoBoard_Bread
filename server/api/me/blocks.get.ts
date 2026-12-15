import { desc, eq } from 'drizzle-orm'
import type { BlockedUserItem, BlocksResponse } from '#shared/types/report'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import { userBlocks, users } from '../../database/schema'
import { requireUser } from '../../utils/session'

export default defineEventHandler(async (event): Promise<BlocksResponse> => {
  await ensureDemoData()

  const user = await requireUser(event)

  const rows = await db
    .select({
      id: userBlocks.id,
      username: users.username,
      displayName: users.displayName,
      avatarUrl: users.avatarUrl,
      blockedAt: userBlocks.createdAt,
    })
    .from(userBlocks)
    .innerJoin(users, eq(userBlocks.blockedUserId, users.id))
    .where(eq(userBlocks.blockerId, user.id))
    .orderBy(desc(userBlocks.createdAt))

  const blocks: BlockedUserItem[] = rows.map((row) => ({
    id: row.id,
    username: row.username,
    displayName: row.displayName,
    avatarUrl: row.avatarUrl,
    blockedAt: row.blockedAt.toISOString(),
  }))

  return { blocks }
})
