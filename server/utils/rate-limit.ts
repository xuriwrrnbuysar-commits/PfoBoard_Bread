import { createError } from 'h3'

interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()

export interface RateLimitOptions {
  limit?: number
  windowMs?: number
}

/**
 * Small in-memory fixed-window limiter. Good enough for a single-node
 * deployment; swap for Redis/Upstash when the app scales horizontally.
 */
export function rateLimit(key: string, options: RateLimitOptions = {}): void {
  const { limit = 10, windowMs = 10 * 60_000 } = options
  const now = Date.now()

  if (buckets.size > 5_000) {
    for (const [bucketKey, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(bucketKey)
    }
  }

  const bucket = buckets.get(key)

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return
  }

  bucket.count += 1

  if (bucket.count > limit) {
    const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
    throw createError({
      statusCode: 429,
      statusMessage: `ลองอีกครั้งบ่อยเกินไป กรุณารอ ${Math.ceil(retryAfter / 60)} นาที`,
      data: { retryAfter },
    })
  }
}

export function resetRateLimit(key: string): void {
  buckets.delete(key)
}
