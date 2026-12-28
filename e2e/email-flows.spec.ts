import { expect, type Page, test } from '@playwright/test'

test.beforeEach(async ({ context }) => {
  // ตัดคำขอฟอนต์ภายนอกเพื่อให้ทดสอบทำงานแบบออฟไลน์ได้และเร็วขึ้น
  await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) => route.abort())
})

let userCounter = 0

function uniqueUser() {
  userCounter += 1
  const stamp = Date.now().toString(36)
  return {
    username: `e2e_${stamp}_${userCounter}`,
    email: `e2e.${stamp}.${userCounter}@pfoboard.th`,
    password: 'e2ePass1234',
  }
}

async function gotoHydrated(page: Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
}

async function registerViaForm(page: Page, user: ReturnType<typeof uniqueUser>) {
  await gotoHydrated(page, '/register')
  await page.locator('#register-username').fill(user.username)
  await page.locator('#register-email').fill(user.email)
  await page.locator('#register-password').fill(user.password)
  await page.getByRole('button', { name: 'สมัครสมาชิก', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'ยืนยันอีเมลของคุณ' })).toBeVisible()
}

async function loginViaForm(page: Page, identifier: string, password: string) {
  await gotoHydrated(page, '/login')
  await page.getByLabel('อีเมลหรือชื่อผู้ใช้').fill(identifier)
  await page.getByLabel('รหัสผ่าน', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click()
}

test.describe('email verification flows', () => {
  test('new registration must verify email and can resend the link', async ({ page }) => {
    const user = uniqueUser()
    await registerViaForm(page, user)

    await expect(page.getByText(user.email)).toBeVisible()
    await expect(page.getByText('โหมดทดลอง: ยังไม่ได้ตั้งค่าอีเมลจริง')).toBeVisible()

    await page.getByRole('button', { name: 'ส่งลิงก์ยืนยันอีกครั้ง' }).click()
    await expect(page.getByRole('status')).toContainText('โหมดทดลอง')

    await page.getByRole('link', { name: /เปิดลิงก์ยืนยันอีเมล/ }).click()
    await expect(page).toHaveURL(/\/verify-email\?token=/)
    await expect(page.getByRole('heading', { name: 'ยืนยันอีเมลเรียบร้อยแล้ว' })).toBeVisible()
    await expect(page.getByText(user.email)).toBeVisible()

    await page.getByRole('link', { name: 'ไปที่แดชบอร์ด' }).click()
    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByRole('heading', { name: 'แดชบอร์ดส่วนตัว' })).toBeVisible()
    await expect(page.getByText('อีเมลของคุณยังไม่ได้รับการยืนยัน')).toHaveCount(0)
  })

  test('unverified banner leads to settings where the user can resend and verify', async ({ page }) => {
    const user = uniqueUser()
    await registerViaForm(page, user)

    await page.getByRole('link', { name: 'ไปที่แดชบอร์ด' }).click()
    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByText('อีเมลของคุณยังไม่ได้รับการยืนยัน')).toBeVisible()

    await page.getByRole('link', { name: /ไปยืนยันอีเมล/ }).click()
    await expect(page).toHaveURL(/\/dashboard\/settings$/)
    await expect(page.getByRole('heading', { name: 'ตั้งค่าบัญชี' })).toBeVisible()
    await expect(page.locator('span.rounded-full', { hasText: 'ยังไม่ยืนยัน' })).toBeVisible()

    await page.getByRole('button', { name: 'ส่งอีเมลยืนยันอีกครั้ง' }).click()
    await expect(page.getByRole('status')).toBeVisible()

    const devLink = page.getByRole('link', { name: /เปิดลิงก์ยืนยันอีเมล/ })
    await expect(devLink).toBeVisible()
    await devLink.click()

    await expect(page.getByRole('heading', { name: 'ยืนยันอีเมลเรียบร้อยแล้ว' })).toBeVisible()
    await page.getByRole('link', { name: 'ไปที่แดชบอร์ด' }).click()
    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByText('อีเมลของคุณยังไม่ได้รับการยืนยัน')).toHaveCount(0)

    await gotoHydrated(page, '/dashboard/settings')
    await expect(page.locator('span.rounded-full', { hasText: 'ยืนยันแล้ว' })).toBeVisible()
  })

  test('changing email requires verifying the new address', async ({ page }) => {
    const user = uniqueUser()
    await registerViaForm(page, user)

    // ยืนยันอีเมลเดิมก่อน
    await page.getByRole('link', { name: /เปิดลิงก์ยืนยันอีเมล/ }).click()
    await expect(page.getByRole('heading', { name: 'ยืนยันอีเมลเรียบร้อยแล้ว' })).toBeVisible()
    await page.getByRole('link', { name: 'ไปที่แดชบอร์ด' }).click()

    await gotoHydrated(page, '/dashboard/settings')
    await expect(page.locator('span.rounded-full', { hasText: 'ยืนยันแล้ว' })).toBeVisible()

    const newEmail = `changed.${Date.now().toString(36)}@pfoboard.th`
    await page.getByRole('button', { name: 'เปลี่ยนอีเมล' }).click()
    await page.locator('#new-email').fill(newEmail)
    await page.locator('#email-password').fill(user.password)
    await page.getByRole('button', { name: 'บันทึกอีเมล' }).click()

    await expect(page.getByRole('status')).toContainText('เปลี่ยนอีเมลเรียบร้อยแล้ว')
    await expect(page.locator('span.rounded-full', { hasText: 'ยังไม่ยืนยัน' })).toBeVisible()
    await expect(page.getByText(newEmail)).toBeVisible()

    await page.getByRole('link', { name: /เปิดลิงก์ยืนยันอีเมล/ }).click()
    await expect(page.getByRole('heading', { name: 'ยืนยันอีเมลเรียบร้อยแล้ว' })).toBeVisible()
    await expect(page.getByText(newEmail)).toBeVisible()

    await page.getByRole('link', { name: 'ไปที่แดชบอร์ด' }).click()
    await gotoHydrated(page, '/dashboard/settings')
    await expect(page.locator('span.rounded-full', { hasText: 'ยืนยันแล้ว' })).toBeVisible()
    await expect(page.getByText(newEmail)).toBeVisible()
  })

  test('invalid verification links show a friendly error', async ({ page }) => {
    await gotoHydrated(page, `/verify-email?token=${'x'.repeat(43)}`)
    await expect(page.getByRole('heading', { name: 'ยืนยันอีเมลไม่สำเร็จ' })).toBeVisible()
    await expect(
      page.getByText('ลิงก์ยืนยันอีเมลไม่ถูกต้องหรือหมดอายุ กรุณาขอลิงก์ใหม่อีกครั้ง'),
    ).toBeVisible()

    await gotoHydrated(page, '/verify-email')
    await expect(
      page.getByText('ลิงก์ยืนยันอีเมลไม่ถูกต้องหรือไม่ครบถ้วน กรุณาขอลิงก์ใหม่อีกครั้ง'),
    ).toBeVisible()
  })
})

test.describe('password reset flow', () => {
  test('forgot password link resets the password and allows login with the new one', async ({ page }) => {
    const user = uniqueUser()
    const newPassword = 'resetPass5678'
    await registerViaForm(page, user)

    // ออกจากระบบบัญชีใหม่เพื่อทดสอบหน้า guest
    await page.getByRole('link', { name: 'ไปที่แดชบอร์ด' }).click()
    await expect(page).toHaveURL(/\/dashboard$/)
    await page.getByRole('button', { name: 'ออกจากระบบ', exact: true }).last().click()
    await expect(page).toHaveURL(/\/login$/)

    await gotoHydrated(page, '/forgot-password')
    await page.locator('#forgot-email').fill(user.email)
    await page.getByRole('button', { name: 'ส่งลิงก์ตั้งรหัสผ่านใหม่' }).click()

    await expect(page.getByRole('heading', { name: 'ตรวจสอบอีเมลของคุณ' })).toBeVisible()
    const devLink = page.getByRole('link', { name: 'ตั้งรหัสผ่านใหม่ (โหมดทดลอง)' })
    await expect(devLink).toBeVisible()
    await devLink.click()

    await expect(page).toHaveURL(/\/reset-password\?token=/)
    await expect(
      page.getByRole('heading', { name: 'ตั้งรหัสผ่านใหม่', level: 1, exact: true }),
    ).toBeVisible()
    await page.locator('#reset-password').fill(newPassword)
    await page.locator('#reset-confirm').fill(newPassword)
    await page.locator('form button[type="submit"]').click()

    await expect(
      page.getByRole('heading', { name: 'ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว' }),
    ).toBeVisible()
    await page.getByRole('link', { name: 'ไปที่หน้าเข้าสู่ระบบ' }).click()
    await expect(page).toHaveURL(/\/login$/)

    await loginViaForm(page, user.email, newPassword)
    await expect(page).toHaveURL(/\/$/)
    await expect(page.locator('header a[href="/dashboard"]')).toBeVisible()
  })

  test('reset page without token shows an invalid-link state', async ({ page }) => {
    await gotoHydrated(page, '/reset-password')
    await expect(page.getByRole('heading', { name: 'ลิงก์ไม่ถูกต้องหรือไม่ครบถ้วน' })).toBeVisible()
  })
})
