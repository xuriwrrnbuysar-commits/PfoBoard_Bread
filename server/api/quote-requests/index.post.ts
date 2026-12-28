import { randomUUID } from 'node:crypto'
import { and, count, eq } from 'drizzle-orm'
import { createError } from 'h3'
import { z } from 'zod'
import { db } from '../../database/client'
import { ensureDemoData } from '../../database/seed'
import { jobRequests, servicePackages, services, notifications } from '../../database/schema'
import { requireUser } from '../../utils/session'
import { readBodyOrThrow } from '../../utils/validation'

const quoteSchema = z.object({
  serviceId: z.string({ error: 'ไม่พบบริการที่เลือก' }).trim().min(1, 'ไม่พบบริการที่เลือก'),
  packageId: z.string({ error: 'กรุณาเลือกแพ็กเกจ' }).trim().min(1, 'กรุณาเลือกแพ็กเกจ'),
  projectName: z
    .string({ error: 'กรุณากรอกชื่อโปรเจกต์หรือแบรนด์' })
    .trim()
    .min(2, 'ชื่อโปรเจกต์ต้องมีอย่างน้อย 2 ตัวอักษร')
    .max(80, 'ชื่อโปรเจกต์ต้องไม่เกิน 80 ตัวอักษร'),
  brief: z
    .string({ error: 'กรุณาอธิบายรายละเอียดโปรเจกต์' })
    .trim()
    .min(10, 'รายละเอียดโปรเจกต์ต้องมีอย่างน้อย 10 ตัวอักษร')
    .max(1000, 'รายละเอียดโปรเจกต์ต้องไม่เกิน 1000 ตัวอักษร'),
  usageNote: z
    .string()
    .trim()
    .max(200, 'การนำไปใช้งานต้องไม่เกิน 200 ตัวอักษร')
    .optional()
    .default(''),
  budget: z.coerce
    .number({ error: 'กรุณากรอกงบประมาณ' })
    .int('งบประมาณต้องเป็นจำนวนเต็ม')
    .min(100, 'งบประมาณต้องอย่างน้อย 100 บาท')
    .max(1000000, 'งบประมาณต้องไม่เกิน 1,000,000 บาท'),
  durationDays: z.coerce
    .number({ error: 'กรุณากรอกระยะเวลา' })
    .int('ระยะเวลาต้องเป็นจำนวนเต็ม')
    .min(1, 'ระยะเวลาต้องอย่างน้อย 1 วัน')
    .max(365, 'ระยะเวลาต้องไม่เกิน 365 วัน'),
})

export default defineEventHandler(async (event) => {
  await ensureDemoData()

  const user = await requireUser(event)
  const body = await readBodyOrThrow(event, quoteSchema)

  const [service] = await db
    .select()
    .from(services)
    .where(and(eq(services.id, body.serviceId), eq(services.isActive, true)))
    .limit(1)

  if (!service) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบบริการนี้ หรือถูกปิดรับงานแล้ว' })
  }

  if (service.creatorId === user.id) {
    throw createError({ statusCode: 400, statusMessage: 'คุณไม่สามารถส่งคำขอจ้างงานให้ตัวเองได้' })
  }

  const [pkg] = await db
    .select()
    .from(servicePackages)
    .where(
      and(eq(servicePackages.id, body.packageId), eq(servicePackages.serviceId, service.id)),
    )
    .limit(1)

  if (!pkg) {
    throw createError({ statusCode: 404, statusMessage: 'ไม่พบแพ็กเกจที่เลือกในบริการนี้' })
  }

  const [row] = await db.select({ value: count() }).from(jobRequests)
  const sequence = Number(row?.value ?? 0) + 1
  const code = `PFB-${new Date().getFullYear()}-${String(sequence).padStart(4, '0')}`
  const id = randomUUID()

  await db.insert(jobRequests).values({
    id,
    code,
    creatorId: service.creatorId,
    clientId: user.id,
    serviceId: service.id,
    packageId: pkg.id,
    clientName: user.displayName,
    clientProject: body.projectName,
    title: `${service.title} (${pkg.name})`,
    brief: body.brief,
    usageNote: body.usageNote,
    budget: body.budget,
    durationDays: body.durationDays,
    status: 'new',
    stage: 0,
    totalStages: 3,
  })

  await db.insert(notifications).values({
    id: randomUUID(),
    userId: service.creatorId,
    type: 'request',
    title: 'มีคำขอจ้างงานใหม่',
    body: `${user.displayName} • ${body.projectName} • ${service.title}`,
    link: `/dashboard/orders/${id}`,
  })

  return { id, code }
})
