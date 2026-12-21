import { createError } from 'h3'
import type { ResendVerificationResponse } from '#shared/types/auth'
import {
  buildEmailVerificationUrl,
  createEmailVerificationToken,
} from '../../utils/email-verification'
import { sendEmailVerificationEmail } from '../../utils/mail'
import { rateLimit } from '../../utils/rate-limit'
import { requireUser } from '../../utils/session'

export default defineEventHandler(async (event): Promise<ResendVerificationResponse> => {
  const user = await requireUser(event)

  if (user.emailVerifiedAt) {
    throw createError({
      statusCode: 409,
      statusMessage: 'อีเมลนี้ได้รับการยืนยันแล้ว',
    })
  }

  rateLimit(`resend-verification:user:${user.id}`, { limit: 3, windowMs: 15 * 60_000 })

  const verifyToken = await createEmailVerificationToken(user.id)
  const verifyUrl = buildEmailVerificationUrl(event, verifyToken)
  const sent = await sendEmailVerificationEmail(event, {
    to: user.email,
    displayName: user.displayName,
    verifyUrl,
  })

  const exposeVerifyLink = String(useRuntimeConfig(event).exposeVerifyLink ?? '') === 'true'

  return {
    sent,
    ...(exposeVerifyLink ? { devVerifyUrl: verifyUrl } : {}),
  }
})
