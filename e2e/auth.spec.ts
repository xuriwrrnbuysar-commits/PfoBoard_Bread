import { expect, type Page, test } from '@playwright/test'

test.beforeEach(async ({ context }) => {
  // ตัดคำขอฟอนต์ภายนอกเพื่อให้ทดสอบทำงานแบบออฟไลน์ได้และเร็วขึ้น
  await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) => route.abort())
})

async function gotoHydrated(page: Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
}

async function loginWithForm(page: Page, identifier: string, password: string) {
  await gotoHydrated(page, '/login')
  await page.getByLabel('อีเมลหรือชื่อผู้ใช้').fill(identifier)
  await page.getByLabel('รหัสผ่าน', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click()
}

test.describe('auth flow', () => {
  test('guest is redirected from dashboard to login with redirect query', async ({ page }) => {
    await gotoHydrated(page, '/dashboard')

    await expect(page).toHaveURL(/\/login\?redirect=\/dashboard$/)
    await expect(page.getByRole('heading', { name: 'เข้าสู่ระบบ' })).toBeVisible()
  })

  test('invalid credentials show a Thai error message', async ({ page }) => {
    await loginWithForm(page, 'demo@pfoboard.th', 'wrong-password')

    await expect(page.getByRole('alert')).toContainText('อีเมล/ชื่อผู้ใช้ หรือรหัสผ่านไม่ถูกต้อง')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('creator logs in, opens dashboard and is redirected away from login', async ({ page }) => {
    await loginWithForm(page, 'demo@pfoboard.th', 'demo1234')

    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByRole('heading', { name: /จ้างครีเอเตอร์มืออาชีพ/ })).toBeVisible()

    await page.locator('header a[href="/dashboard"]').click()
    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByRole('heading', { name: 'แดชบอร์ดส่วนตัว' })).toBeVisible()
    await expect(page.getByText('ครีเอเตอร์', { exact: true })).toBeVisible()

    // ผู้ใช้ที่ล็อกอินแล้วไม่ควรกลับไปหน้า login ได้
    await page.goto('/login')
    await expect(page).not.toHaveURL(/\/login/)
  })

  test('trial client login works and role is shown on dashboard', async ({ page }) => {
    await gotoHydrated(page, '/login')

    await page.getByRole('button', { name: /ทดลองเป็นผู้ว่าจ้าง/ }).click()

    await expect(page).toHaveURL(/\/$/)
    await page.goto('/dashboard')
    await expect(page.getByRole('heading', { name: 'แดชบอร์ดส่วนตัว' })).toBeVisible()
    await expect(page.getByText('ผู้ว่าจ้าง', { exact: true })).toBeVisible()
  })

  test('logout revokes access to dashboard', async ({ page }) => {
    await gotoHydrated(page, '/login')
    await page.getByRole('button', { name: /ทดลองเป็นครีเอเตอร์/ }).click()
    await expect(page).toHaveURL(/\/$/)

    await gotoHydrated(page, '/dashboard')
    await expect(page.getByRole('heading', { name: 'แดชบอร์ดส่วนตัว' })).toBeVisible()

    await page.getByRole('button', { name: 'ออกจากระบบ', exact: true }).last().click()
    await expect(page).toHaveURL(/\/login$/)

    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/login\?redirect=\/dashboard$/)
  })
})
