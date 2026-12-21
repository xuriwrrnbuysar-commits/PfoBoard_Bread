import { afterEach, describe, expect, it, vi } from 'vitest'
import { rateLimit, resetRateLimit } from '../server/utils/rate-limit'

afterEach(() => {
  vi.useRealTimers()
})

describe('rateLimit', () => {
  it('allows requests up to the limit and throws 429 afterwards', () => {
    const key = `test-limit-${Math.random()}`
    rateLimit(key, { limit: 2, windowMs: 60_000 })
    rateLimit(key, { limit: 2, windowMs: 60_000 })

    try {
      rateLimit(key, { limit: 2, windowMs: 60_000 })
      throw new Error('expected rateLimit to throw')
    } catch (error) {
      const err = error as { statusCode?: number; data?: { retryAfter?: number } }
      expect(err.statusCode).toBe(429)
      expect(err.data?.retryAfter).toBeGreaterThanOrEqual(1)
    }
  })

  it('resets the counter via resetRateLimit', () => {
    const key = `test-reset-${Math.random()}`
    rateLimit(key, { limit: 1, windowMs: 60_000 })
    expect(() => rateLimit(key, { limit: 1, windowMs: 60_000 })).toThrow()

    resetRateLimit(key)
    expect(() => rateLimit(key, { limit: 1, windowMs: 60_000 })).not.toThrow()
  })

  it('starts a new window after the previous window expires', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const key = `test-window-${Math.random()}`

    rateLimit(key, { limit: 1, windowMs: 10_000 })
    expect(() => rateLimit(key, { limit: 1, windowMs: 10_000 })).toThrow()

    vi.advanceTimersByTime(10_001)
    expect(() => rateLimit(key, { limit: 1, windowMs: 10_000 })).not.toThrow()
  })

  it('tracks keys independently', () => {
    const a = `test-a-${Math.random()}`
    const b = `test-b-${Math.random()}`

    rateLimit(a, { limit: 1, windowMs: 60_000 })
    expect(() => rateLimit(b, { limit: 1, windowMs: 60_000 })).not.toThrow()
  })
})
