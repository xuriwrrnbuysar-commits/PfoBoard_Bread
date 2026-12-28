import { expect, type Page, test } from '@playwright/test'

test.beforeEach(async ({ context }) => {
  await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) => route.abort())
})

async function gotoHydrated(page: Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
}

test.describe('discover and navigation', () => {
  test('home shows seeded portfolios and opens a real portfolio detail page', async ({ page }) => {
    await gotoHydrated(page, '/')

    await expect(page.getByRole('heading', { name: /จ้างครีเอเตอร์มืออาชีพ/ })).toBeVisible()

    const firstCard = page.locator('a[href^="/portfolio/"]').first()
    await expect(firstCard).toBeVisible()
    const title = (await firstCard.locator('h3').innerText()).trim()

    await firstCard.click()
    await expect(page).toHaveURL(/\/portfolio\/[^/]+$/)
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible()
    await expect(page.getByText('ไม่พบผลงานนี้ หรือถูกลบไปแล้ว')).toHaveCount(0)
  })

  test('header search navigates to search results', async ({ page }) => {
    await gotoHydrated(page, '/')

    const searchForm = page.locator('header form[role="search"]').first()
    await searchForm.getByRole('searchbox').fill('โลโก้')
    await searchForm.getByRole('searchbox').press('Enter')

    await expect(page).toHaveURL(/\/search\?q=/)
    await expect(page.getByRole('heading', { name: 'ค้นหาผลงานและครีเอเตอร์' })).toBeVisible()
    await expect(page.getByRole('searchbox', { name: 'ค้นหาผลงานหรือทักษะ' })).toHaveValue('โลโก้')
  })

  test('creator profile page loads seeded creator data', async ({ page }) => {
    await gotoHydrated(page, '/creators/kittipop_art')

    await expect(page).toHaveURL(/\/creators\/kittipop_art$/)
    await expect(page.getByRole('heading', { name: 'กิตติภพ อาร์ตเวิร์ก' })).toBeVisible()
    await expect(page.getByText('ไม่พบครีเอเตอร์รายนี้')).toHaveCount(0)
  })

  test('unknown portfolio returns a friendly not-found state', async ({ page }) => {
    const response = await page.goto('/portfolio/does-not-exist')

    expect(response?.status()).toBe(404)
    await expect(page.getByText('ไม่พบผลงานนี้ หรือถูกลบไปแล้ว')).toBeVisible()
  })
})
