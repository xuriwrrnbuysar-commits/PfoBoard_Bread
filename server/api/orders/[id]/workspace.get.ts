import { asc, eq } from 'drizzle-orm'
import { createError, getRouterParam } from 'h3'
import type {
  WorkspaceComment,
  WorkspaceFile,
  WorkspaceResponse,
  WorkspaceStage,
  WorkspaceStageStatus,
} from '#shared/types/workspace'
import { db } from '../../../database/client'
import { ensureDemoData } from '../../../database/seed'
import {
  jobRequests,
  orderStageComments,
  orderStageFiles,
  users,
} from '../../../database/schema'
import { requireUser } from '../../../utils/session'
import { buildOrderStages, stageDetail, stageTitle } from '../../../utils/order-stages'

export default defineEventHandler(async (event): Promise<WorkspaceResponse> => {
  await ensureDemoData()

  const user = await requireUser(event)
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ไม่พบรหัสคำสั่งจ้าง' })
  }

  const [order] = await db
    .select({
      id: jobRequests.id,
      code: jobRequests.code,
      title: jobRequests.title,
      status: jobRequests.status,
      stage: jobRequests.stage,
      totalStages: jobRequests.totalStages,
      budget: jobRequests.budget,
      durationDays: jobRequests.durationDays,
      creatorId: jobRequests.creatorId,
      clientId: jobRequests.clientId,
      creatorName: users.displayName,
      creatorUsername: users.username,
    })
    .from(jobRequests)
    .innerJoin(users, eq(jobRequests.creatorId, users.id))
    .where(eq(jobRequests.id, id))
    .limit(1)

  if (!order) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบคำสั่งจ้างนี้' })
  }

  const isCreator = order.creatorId === user.id
  const isClient = order.clientId === user.id

  if (!isCreator && !isClient) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบคำสั่งจ้างนี้ในบัญชีของคุณ' })
  }

  const [clientUser] = await db
    .select({ name: users.displayName, project: jobRequests.clientProject })
    .from(jobRequests)
    .leftJoin(users, eq(jobRequests.clientId, users.id))
    .where(eq(jobRequests.id, id))
    .limit(1)

  const fileRows = await db
    .select({
      id: orderStageFiles.id,
      stage: orderStageFiles.stage,
      fileName: orderStageFiles.fileName,
      mimeType: orderStageFiles.mimeType,
      sizeBytes: orderStageFiles.sizeBytes,
      dataUrl: orderStageFiles.dataUrl,
      createdAt: orderStageFiles.createdAt,
      uploaderName: users.displayName,
      uploaderRole: users.role,
    })
    .from(orderStageFiles)
    .innerJoin(users, eq(orderStageFiles.uploadedBy, users.id))
    .where(eq(orderStageFiles.orderId, id))
    .orderBy(asc(orderStageFiles.createdAt))

  const commentRows = await db
    .select({
      id: orderStageComments.id,
      stage: orderStageComments.stage,
      body: orderStageComments.body,
      createdAt: orderStageComments.createdAt,
      authorName: users.displayName,
      authorRole: users.role,
    })
    .from(orderStageComments)
    .innerJoin(users, eq(orderStageComments.userId, users.id))
    .where(eq(orderStageComments.orderId, id))
    .orderBy(asc(orderStageComments.createdAt))

  const filesByStage = new Map<number, WorkspaceFile[]>()
  for (const row of fileRows) {
    const list = filesByStage.get(row.stage) ?? []
    list.push({
      id: row.id,
      fileName: row.fileName,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      downloadUrl: row.dataUrl,
      uploadedByName: row.uploaderName,
      uploadedByRole: row.uploaderRole === 'creator' ? 'creator' : 'client',
      createdAt: row.createdAt.toISOString(),
    })
    filesByStage.set(row.stage, list)
  }

  const commentsByStage = new Map<number, WorkspaceComment[]>()
  for (const row of commentRows) {
    const list = commentsByStage.get(row.stage) ?? []
    list.push({
      id: row.id,
      body: row.body,
      authorName: row.authorName,
      authorRole: row.authorRole === 'creator' ? 'creator' : 'client',
      createdAt: row.createdAt.toISOString(),
    })
    commentsByStage.set(row.stage, list)
  }

  const priceStages = buildOrderStages(order.totalStages, order.budget, order.durationDays)
  const orderStatus = order.status
  const orderStage = order.stage

  function statusFor(position: number): WorkspaceStageStatus {
    if (orderStatus === 'completed') return 'completed'
    if (position < orderStage) return 'completed'
    if (position === orderStage) return 'active'
    return 'pending'
  }

  const stages: WorkspaceStage[] = priceStages.map((item) => ({
    number: item.position,
    title: stageTitle(item.position),
    detail: stageDetail(item.position),
    amount: item.amount,
    durationDays: item.durationDays,
    status: statusFor(item.position),
    files: filesByStage.get(item.position) ?? [],
    comments: commentsByStage.get(item.position) ?? [],
  }))

  return {
    order: {
      id: order.id,
      code: order.code,
      title: order.title,
      status: order.status,
      stage: order.stage,
      totalStages: order.totalStages,
      budget: order.budget,
      durationDays: order.durationDays,
      viewerRole: isCreator ? 'creator' : 'client',
      creatorName: order.creatorName,
      creatorUsername: order.creatorUsername,
      clientName: clientUser?.name ?? '',
      clientProject: clientUser?.project ?? '',
    },
    stages,
    canApprove:
      isClient && order.status === 'in_progress' && order.stage <= order.totalStages,
  }
})
