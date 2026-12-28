import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestServer, type TestServer } from './server'

let server: TestServer

beforeAll(async () => {
  server = await startTestServer()
}, 180_000)

afterAll(async () => {
  await server?.stop()
})

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = Record<string, any>

interface ApiResponse<T = Json> {
  status: number
  body: T
  cookie: string
  setCookies: string[]
}

async function api<T = Json>(
  path: string,
  options: { method?: string; body?: unknown; cookie?: string } = {},
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {}
  if (options.body !== undefined) headers['content-type'] = 'application/json'
  if (options.cookie) headers.cookie = options.cookie

  const response = await fetch(`${server.baseUrl}${path}`, {
    method: options.method ?? (options.body !== undefined ? 'POST' : 'GET'),
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  })

  const text = await response.text()
  let body: unknown = null
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      body = text
    }
  }

  const setCookies = response.headers.getSetCookie?.() ?? []
  return {
    status: response.status,
    body: body as T,
    cookie: setCookies.map((item) => item.split(';')[0]).join('; '),
    setCookies,
  }
}

function tokenFromUrl(url: unknown, expectedPath: string): string {
  expect(typeof url).toBe('string')
  const parsed = new URL(String(url))
  expect(parsed.pathname).toBe(expectedPath)
  const token = parsed.searchParams.get('token') ?? ''
  expect(token.length).toBeGreaterThan(20)
  return token
}

describe('public discovery API', () => {
  it('serves seeded home and categories data', async () => {
    const home = await api('/api/home')
    expect(home.status).toBe(200)
    expect(home.body.categories[0].id).toBe('all')
    expect(Array.isArray(home.body.featuredPortfolios)).toBe(true)
    expect(home.body.stats.portfolios).toBeGreaterThan(0)
    expect(home.body.stats.creators).toBeGreaterThan(0)

    const categories = await api('/api/categories')
    expect(categories.status).toBe(200)
    expect(categories.body.categories.length).toBeGreaterThan(1)
  })

  it('lists, filters and returns portfolio details', async () => {
    const list = await api('/api/portfolios')
    expect(list.status).toBe(200)
    expect(list.body.portfolios.length).toBeGreaterThan(0)
    const first = list.body.portfolios[0]

    const detail = await api(`/api/portfolios/${first.id}`)
    expect(detail.status).toBe(200)
    expect(detail.body.portfolio.title).toBe(first.title)
    expect(detail.body.portfolio.creator.name).toBe(first.creator)

    const filtered = await api(
      `/api/portfolios?category=${encodeURIComponent(first.category)}&available=true`,
    )
    expect(filtered.status).toBe(200)
    for (const item of filtered.body.portfolios) {
      expect(item.category).toBe(first.category)
      expect(item.status).toBe('available')
    }

    const missing = await api('/api/portfolios/does-not-exist')
    expect(missing.status).toBe(404)
    expect(missing.body.statusMessage).toBe('ไม่พบผลงานนี้ หรือถูกลบไปแล้ว')

    const invalid = await api('/api/portfolios?limit=999')
    expect(invalid.status).toBe(422)

    const search = await api(`/api/portfolios?q=${encodeURIComponent('โลโก้')}`)
    expect(search.status).toBe(200)
    expect(Array.isArray(search.body.portfolios)).toBe(true)
  })

  it('returns creator profile and 404 for unknown creator', async () => {
    const creator = await api('/api/creators/kittipop_art')
    expect(creator.status).toBe(200)
    expect(creator.body.creator.name).toBe('กิตติภพ อาร์ตเวิร์ก')
    expect(creator.body.portfolios.length).toBeGreaterThan(0)
    expect(Array.isArray(creator.body.reviews)).toBe(true)

    const missing = await api('/api/creators/unknown_creator')
    expect(missing.status).toBe(404)
    expect(missing.body.statusMessage).toBe('ไม่พบครีเอเตอร์รายนี้')
  })
})

describe('auth and private API', () => {
  it('guards private endpoints and handles login/session/logout', async () => {
    const guestSession = await api('/api/auth/session')
    expect(guestSession.status).toBe(200)
    expect(guestSession.body.user).toBeNull()

    const guestDashboard = await api('/api/me/dashboard')
    expect(guestDashboard.status).toBe(401)

    const badLogin = await api('/api/auth/login', {
      body: { identifier: 'demo@pfoboard.th', password: 'wrong-password', remember: true },
    })
    expect(badLogin.status).toBe(401)
    expect(badLogin.body.statusMessage).toBe('อีเมล/ชื่อผู้ใช้ หรือรหัสผ่านไม่ถูกต้อง')

    const login = await api('/api/auth/login', {
      body: { identifier: 'demo@pfoboard.th', password: 'demo1234', remember: true },
    })
    expect(login.status).toBe(200)
    expect(login.body.user).toMatchObject({
      username: 'demo_creator',
      role: 'creator',
      emailVerified: true,
    })
    expect(
      login.setCookies.some(
        (item) => item.startsWith('pfoboard_session=') && /HttpOnly/i.test(item),
      ),
    ).toBe(true)

    const session = await api('/api/auth/session', { cookie: login.cookie })
    expect(session.body.user.email).toBe('demo@pfoboard.th')

    const dashboard = await api('/api/me/dashboard', { cookie: login.cookie })
    expect(dashboard.status).toBe(200)
    expect(dashboard.body.summary).toBeTypeOf('object')

    const forbidden = await api('/api/admin/overview', { cookie: login.cookie })
    expect(forbidden.status).toBe(403)

    const logout = await api('/api/auth/logout', { method: 'POST', cookie: login.cookie })
    expect(logout.status).toBe(200)

    const afterLogout = await api('/api/auth/session', { cookie: login.cookie })
    expect(afterLogout.body.user).toBeNull()

    const dashboardAfterLogout = await api('/api/me/dashboard', { cookie: login.cookie })
    expect(dashboardAfterLogout.status).toBe(401)
  })

  it('allows admin overview only for admin accounts', async () => {
    const adminLogin = await api('/api/auth/login', {
      body: { identifier: 'admin@pfoboard.th', password: 'admin1234', remember: false },
    })
    expect(adminLogin.status).toBe(200)
    expect(adminLogin.body.user.role).toBe('admin')

    const overview = await api('/api/admin/overview', { cookie: adminLogin.cookie })
    expect(overview.status).toBe(200)
    expect(overview.body.stats.totalUsers).toBeGreaterThan(0)
    expect(Array.isArray(overview.body.monthly)).toBe(true)
    expect(Array.isArray(overview.body.recentUsers)).toBe(true)
  })

  it('registers an unverified user, verifies via link, and handles resend/email change', async () => {
    const register = await api('/api/auth/register', {
      body: {
        username: 'api_verify_user',
        email: 'api.verify@pfoboard.th',
        password: 'verify1234',
        role: 'creator',
      },
    })
    expect(register.status).toBe(201)
    expect(register.body.user).toMatchObject({
      username: 'api_verify_user',
      email: 'api.verify@pfoboard.th',
      role: 'creator',
      emailVerified: false,
    })
    expect(register.body.verificationSent).toBe(false)
    expect(register.cookie).toContain('pfoboard_session=')

    const cookie = register.cookie
    const initialToken = tokenFromUrl(register.body.devVerifyUrl, '/verify-email')

    const sessionBefore = await api('/api/auth/session', { cookie })
    expect(sessionBefore.body.user.emailVerified).toBe(false)

    const resend = await api('/api/auth/resend-verification', { method: 'POST', cookie })
    expect(resend.status).toBe(200)
    expect(resend.body.sent).toBe(false)
    const newToken = tokenFromUrl(resend.body.devVerifyUrl, '/verify-email')
    expect(newToken).not.toBe(initialToken)

    const oldTokenAttempt = await api('/api/auth/verify-email', {
      body: { token: initialToken },
    })
    expect(oldTokenAttempt.status).toBe(400)

    const malformedToken = await api('/api/auth/verify-email', {
      body: { token: 'invalid-token' },
    })
    expect(malformedToken.status).toBe(422)

    const verify = await api('/api/auth/verify-email', { body: { token: newToken } })
    expect(verify.status).toBe(200)
    expect(verify.body).toEqual({ verified: true, email: 'api.verify@pfoboard.th' })

    const sessionAfter = await api('/api/auth/session', { cookie })
    expect(sessionAfter.body.user.emailVerified).toBe(true)

    const replay = await api('/api/auth/verify-email', { body: { token: newToken } })
    expect(replay.status).toBe(400)

    const resendVerified = await api('/api/auth/resend-verification', {
      method: 'POST',
      cookie,
    })
    expect(resendVerified.status).toBe(409)

    const wrongPassword = await api('/api/me/email', {
      cookie,
      body: { email: 'api.verify.new@pfoboard.th', password: 'wrong-password' },
    })
    expect(wrongPassword.status).toBe(400)
    expect(wrongPassword.body.statusMessage).toBe('รหัสผ่านไม่ถูกต้อง')

    const conflict = await api('/api/me/email', {
      cookie,
      body: { email: 'demo@pfoboard.th', password: 'verify1234' },
    })
    expect(conflict.status).toBe(409)

    const change = await api('/api/me/email', {
      cookie,
      body: { email: 'api.verify.new@pfoboard.th', password: 'verify1234' },
    })
    expect(change.status).toBe(200)
    expect(change.body).toMatchObject({
      email: 'api.verify.new@pfoboard.th',
      emailVerified: false,
    })
    const changeToken = tokenFromUrl(change.body.devVerifyUrl, '/verify-email')

    const sessionAfterChange = await api('/api/auth/session', { cookie })
    expect(sessionAfterChange.body.user).toMatchObject({
      email: 'api.verify.new@pfoboard.th',
      emailVerified: false,
    })

    const verifyChange = await api('/api/auth/verify-email', {
      body: { token: changeToken },
    })
    expect(verifyChange.status).toBe(200)
    expect(verifyChange.body.email).toBe('api.verify.new@pfoboard.th')

    const sessionAfterChangeVerify = await api('/api/auth/session', { cookie })
    expect(sessionAfterChangeVerify.body.user.emailVerified).toBe(true)
  })

  it('rejects duplicate accounts and invalid registration input', async () => {
    const duplicateEmail = await api('/api/auth/register', {
      body: {
        username: 'api_other_user',
        email: 'api.verify.new@pfoboard.th',
        password: 'verify1234',
        role: 'creator',
      },
    })
    expect(duplicateEmail.status).toBe(409)
    expect(duplicateEmail.body.statusMessage).toBe('อีเมลนี้ถูกใช้งานแล้ว ลองเข้าสู่ระบบแทน')

    const duplicateUsername = await api('/api/auth/register', {
      body: {
        username: 'api_verify_user',
        email: 'api.other@pfoboard.th',
        password: 'verify1234',
        role: 'client',
      },
    })
    expect(duplicateUsername.status).toBe(409)
    expect(duplicateUsername.body.statusMessage).toBe(
      'ชื่อผู้ใช้นี้ถูกใช้งานแล้ว กรุณาเลือกชื่ออื่น',
    )

    const invalid = await api('/api/auth/register', {
      body: { username: 'ab', email: 'not-an-email', password: 'short', role: 'client' },
    })
    expect(invalid.status).toBe(422)
    expect(invalid.body.statusMessage).toBe('ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร')
  })

  it('resets password with a single-use link and revokes old sessions', async () => {
    const clientLogin = await api('/api/auth/login', {
      body: { identifier: 'client@pfoboard.th', password: 'client1234', remember: true },
    })
    expect(clientLogin.status).toBe(200)
    const oldCookie = clientLogin.cookie

    const forgot = await api('/api/auth/forgot-password', {
      body: { email: 'client@pfoboard.th' },
    })
    expect(forgot.status).toBe(200)
    expect(forgot.body.sent).toBe(true)
    const resetToken = tokenFromUrl(forgot.body.devResetUrl, '/reset-password')

    const unknown = await api('/api/auth/forgot-password', {
      body: { email: 'nobody-here@pfoboard.th' },
    })
    expect(unknown.status).toBe(200)
    expect(unknown.body).toEqual({ sent: true })

    const mismatch = await api('/api/auth/reset-password', {
      body: {
        token: resetToken,
        password: 'clientNew1234',
        confirmPassword: 'different1234',
      },
    })
    expect(mismatch.status).toBe(422)
    expect(mismatch.body.statusMessage).toBe('รหัสผ่านยืนยันไม่ตรงกัน')

    const samePassword = await api('/api/auth/reset-password', {
      body: {
        token: resetToken,
        password: 'client1234',
        confirmPassword: 'client1234',
      },
    })
    expect(samePassword.status).toBe(422)
    expect(samePassword.body.statusMessage).toBe('รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม')

    const reset = await api('/api/auth/reset-password', {
      body: {
        token: resetToken,
        password: 'clientNew1234',
        confirmPassword: 'clientNew1234',
      },
    })
    expect(reset.status).toBe(200)
    expect(reset.body).toEqual({ reset: true })

    const replay = await api('/api/auth/reset-password', {
      body: {
        token: resetToken,
        password: 'anotherNew1234',
        confirmPassword: 'anotherNew1234',
      },
    })
    expect(replay.status).toBe(400)

    const oldSession = await api('/api/me/dashboard', { cookie: oldCookie })
    expect(oldSession.status).toBe(401)

    const oldPasswordLogin = await api('/api/auth/login', {
      body: { identifier: 'client@pfoboard.th', password: 'client1234', remember: false },
    })
    expect(oldPasswordLogin.status).toBe(401)

    const newPasswordLogin = await api('/api/auth/login', {
      body: { identifier: 'client@pfoboard.th', password: 'clientNew1234', remember: false },
    })
    expect(newPasswordLogin.status).toBe(200)
    expect(newPasswordLogin.body.user.role).toBe('client')
  })
})
