import { desc, eq } from 'drizzle-orm'
import type {
  CollectionBoard,
  CollectionsResponse,
  CollectionWork,
} from '#shared/types/collection'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import { collectionItems, collections, portfolios, users } from '../../database/schema'
import { requireUser } from '../../utils/session'

export default defineEventHandler(async (event): Promise<CollectionsResponse> => {
  await ensureDemoData()

  const user = await requireUser(event)

  const boardRows = await db
    .select()
    .from(collections)
    .where(eq(collections.userId, user.id))
    .orderBy(desc(collections.updatedAt))

  const itemRows = await db
    .select({
      collectionId: collectionItems.collectionId,
      portfolioId: portfolios.id,
      title: portfolios.title,
      coverImage: portfolios.coverImage,
      category: portfolios.category,
      likes: portfolios.likes,
      creatorName: users.displayName,
    })
    .from(collectionItems)
    .innerJoin(collections, eq(collectionItems.collectionId, collections.id))
    .innerJoin(portfolios, eq(collectionItems.portfolioId, portfolios.id))
    .innerJoin(users, eq(portfolios.creatorId, users.id))
    .where(eq(collections.userId, user.id))
    .orderBy(desc(collectionItems.addedAt))

  const workByCollection = new Map<string, CollectionWork[]>()

  for (const row of itemRows) {
    const list = workByCollection.get(row.collectionId) ?? []
    list.push({
      id: row.portfolioId,
      title: row.title,
      coverImage: row.coverImage,
      category: row.category,
      creatorName: row.creatorName,
      likes: row.likes,
    })
    workByCollection.set(row.collectionId, list)
  }

  const boards: CollectionBoard[] = boardRows.map((row) => {
    const items = workByCollection.get(row.id) ?? []
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      count: items.length,
      updatedAt: row.updatedAt.toISOString(),
      items,
    }
  })

  const savedMap = new Map<string, CollectionWork>()
  for (const items of workByCollection.values()) {
    for (const item of items) {
      if (!savedMap.has(item.id)) savedMap.set(item.id, item)
    }
  }

  return {
    collections: boards,
    savedWorks: Array.from(savedMap.values()),
  }
})
