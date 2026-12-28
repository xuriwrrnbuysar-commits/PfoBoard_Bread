import { randomUUID } from 'node:crypto'
import { db } from '../database/client'
import { auditLogs, type UserRow } from '../database/schema'

export async function logAdminAction(
  admin: UserRow,
  action: string,
  detail: string,
): Promise<void> {
  await db.insert(auditLogs).values({
    id: randomUUID(),
    adminId: admin.id,
    adminName: admin.displayName || admin.username,
    action,
    detail,
  })
}
