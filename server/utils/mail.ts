import type { H3Event } from 'h3'

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!,
  )
}

interface MailPayload {
  to: string
  subject: string
  text: string
  html: string
}

interface MailDeliveryContext {
  devLog: string
  missingKeyWarning: string
}

/**
 * Send an email through Resend when NUXT_RESEND_API_KEY is configured.
 * Returns true only when Resend accepted the message.
 */
async function deliverMail(
  event: H3Event,
  payload: MailPayload,
  context: MailDeliveryContext,
): Promise<boolean> {
  const config = useRuntimeConfig(event)
  const apiKey = String(config.resendApiKey ?? '').trim()
  const exposeDevLinks =
    String(config.exposeResetLink ?? '') === 'true' ||
    String(config.exposeVerifyLink ?? '') === 'true'

  if (!apiKey) {
    if (process.env.NODE_ENV !== 'production' || exposeDevLinks) {
      console.info(context.devLog)
    } else {
      console.warn(context.missingKeyWarning)
    }
    return false
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: String(config.mailFrom ?? '').trim() || 'PfoBoard <onboarding@resend.dev>',
        to: [payload.to],
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
      }),
    })

    if (!response.ok) {
      console.error(`[pfoboard] ส่งอีเมลไม่สำเร็จ (${response.status})`)
      return false
    }

    return true
  } catch (error) {
    console.error('[pfoboard] ส่งอีเมลไม่สำเร็จ', error)
    return false
  }
}

export interface PasswordResetEmailInput {
  to: string
  displayName: string
  resetUrl: string
}

/** Send the reset link through Resend when configured; otherwise log guidance for local testing. */
export async function sendPasswordResetEmail(
  event: H3Event,
  input: PasswordResetEmailInput,
): Promise<void> {
  const name = escapeHtml(input.displayName)
  const url = escapeHtml(input.resetUrl)

  await deliverMail(
    event,
    {
      to: input.to,
      subject: 'ตั้งรหัสผ่านใหม่สำหรับบัญชี PfoBoard ของคุณ',
      text: [
        `สวัสดี ${input.displayName}`,
        '',
        'เราได้รับคำขอตั้งรหัสผ่านใหม่สำหรับบัญชี PfoBoard ของคุณ',
        'กรุณาเปิดลิงก์ด้านล่างภายใน 30 นาทีเพื่อตั้งรหัสผ่านใหม่:',
        input.resetUrl,
        '',
        'หากคุณไม่ได้เป็นผู้ขอ ไม่ต้องดำเนินการใด ๆ รหัสผ่านเดิมยังใช้งานได้ตามปกติ',
      ].join('\n'),
      html: `
        <div style="font-family: 'Sarabun', Arial, sans-serif; color: #4A443C; line-height: 1.6;">
          <h2 style="font-family: 'Kanit', Arial, sans-serif; color: #8B5E3C;">ตั้งรหัสผ่านใหม่สำหรับ PfoBoard</h2>
          <p>สวัสดี ${name}</p>
          <p>เราได้รับคำขอตั้งรหัสผ่านใหม่สำหรับบัญชี PfoBoard ของคุณ กรุณากดลิงก์ด้านล่างภายใน 30 นาที</p>
          <p>
            <a href="${url}" style="display: inline-block; padding: 10px 20px; background: #8B5E3C; color: #FFFFFF; text-decoration: none; border-radius: 6px;">
              ตั้งรหัสผ่านใหม่
            </a>
          </p>
          <p style="font-size: 13px; color: #6B6258;">หากปุ่มไม่ทำงาน สามารถคัดลอกลิงก์นี้ไปเปิดในเบราว์เซอร์:<br>${url}</p>
          <p style="font-size: 13px; color: #6B6258;">หากคุณไม่ได้เป็นผู้ขอ ไม่ต้องดำเนินการใด ๆ รหัสผ่านเดิมยังใช้งานได้ตามปกติ</p>
        </div>
      `,
    },
    {
      devLog: `[pfoboard] ลิงก์รีเซ็ตรหัสผ่านสำหรับ ${input.to}: ${input.resetUrl}`,
      missingKeyWarning:
        '[pfoboard] ยังไม่ได้ตั้งค่า NUXT_RESEND_API_KEY จึงไม่สามารถส่งอีเมลรีเซ็ตรหัสผ่านได้',
    },
  )
}

export interface EmailVerificationInput {
  to: string
  displayName: string
  verifyUrl: string
}

/** Send the email verification link through Resend when configured. */
export async function sendEmailVerificationEmail(
  event: H3Event,
  input: EmailVerificationInput,
): Promise<boolean> {
  const name = escapeHtml(input.displayName)
  const url = escapeHtml(input.verifyUrl)

  return deliverMail(
    event,
    {
      to: input.to,
      subject: 'ยืนยันอีเมลสำหรับบัญชี PfoBoard ของคุณ',
      text: [
        `สวัสดี ${input.displayName}`,
        '',
        'ขอบคุณที่สมัครสมาชิก PfoBoard กรุณาเปิดลิงก์ด้านล่างภายใน 24 ชั่วโมงเพื่อยืนยันอีเมลของคุณ:',
        input.verifyUrl,
        '',
        'หากคุณไม่ได้เป็นผู้สร้างบัญชีนี้ ไม่ต้องดำเนินการใด ๆ',
      ].join('\n'),
      html: `
        <div style="font-family: 'Sarabun', Arial, sans-serif; color: #4A443C; line-height: 1.6;">
          <h2 style="font-family: 'Kanit', Arial, sans-serif; color: #8B5E3C;">ยืนยันอีเมลสำหรับ PfoBoard</h2>
          <p>สวัสดี ${name}</p>
          <p>ขอบคุณที่สมัครสมาชิก PfoBoard กรุณากดลิงก์ด้านล่างภายใน 24 ชั่วโมงเพื่อยืนยันอีเมลของคุณ</p>
          <p>
            <a href="${url}" style="display: inline-block; padding: 10px 20px; background: #8B5E3C; color: #FFFFFF; text-decoration: none; border-radius: 6px;">
              ยืนยันอีเมล
            </a>
          </p>
          <p style="font-size: 13px; color: #6B6258;">หากปุ่มไม่ทำงาน สามารถคัดลอกลิงก์นี้ไปเปิดในเบราว์เซอร์:<br>${url}</p>
          <p style="font-size: 13px; color: #6B6258;">หากคุณไม่ได้เป็นผู้สร้างบัญชีนี้ ไม่ต้องดำเนินการใด ๆ</p>
        </div>
      `,
    },
    {
      devLog: `[pfoboard] ลิงก์ยืนยันอีเมลสำหรับ ${input.to}: ${input.verifyUrl}`,
      missingKeyWarning:
        '[pfoboard] ยังไม่ได้ตั้งค่า NUXT_RESEND_API_KEY จึงไม่สามารถส่งอีเมลยืนยันอีเมลได้',
    },
  )
}
