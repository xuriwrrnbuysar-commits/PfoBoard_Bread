import type { H3Event } from 'h3'

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!,
  )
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
  const config = useRuntimeConfig(event)
  const apiKey = String(config.resendApiKey ?? '').trim()
  const exposeResetLink = String(config.exposeResetLink ?? '') === 'true'

  if (!apiKey) {
    if (process.env.NODE_ENV !== 'production' || exposeResetLink) {
      console.info(`[pfoboard] ลิงก์รีเซ็ตรหัสผ่านสำหรับ ${input.to}: ${input.resetUrl}`)
    } else {
      console.warn('[pfoboard] ยังไม่ได้ตั้งค่า NUXT_RESEND_API_KEY จึงไม่สามารถส่งอีเมลรีเซ็ตรหัสผ่านได้')
    }
    return
  }

  const name = escapeHtml(input.displayName)
  const url = escapeHtml(input.resetUrl)

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: String(config.mailFrom ?? '').trim() || 'PfoBoard <onboarding@resend.dev>',
        to: [input.to],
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
      }),
    })

    if (!response.ok) {
      console.error(`[pfoboard] ส่งอีเมลรีเซ็ตรหัสผ่านไม่สำเร็จ (${response.status})`)
    }
  } catch (error) {
    console.error('[pfoboard] ส่งอีเมลรีเซ็ตรหัสผ่านไม่สำเร็จ', error)
  }
}
