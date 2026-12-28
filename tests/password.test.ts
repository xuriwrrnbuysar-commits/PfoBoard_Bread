import { describe, expect, it } from 'vitest'
import { hashPassword, verifyPassword } from '../server/utils/password'

describe('password hashing', () => {
  it('stores a scrypt hash with a random salt', async () => {
    const first = await hashPassword('demo1234')
    const second = await hashPassword('demo1234')

    expect(first).toMatch(/^scrypt\$16384\$8\$1\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+$/)
    expect(first).not.toBe(second)
    expect(first).not.toContain('demo1234')
  })

  it('verifies the correct password and rejects a wrong one', async () => {
    const stored = await hashPassword('demo1234')

    await expect(verifyPassword('demo1234', stored)).resolves.toBe(true)
    await expect(verifyPassword('demo12345', stored)).resolves.toBe(false)
    await expect(verifyPassword('', stored)).resolves.toBe(false)
  })

  it('treats Unicode normalization equivalents as the same password', async () => {
    const stored = await hashPassword('caf\u00e9')

    await expect(verifyPassword('cafe\u0301', stored)).resolves.toBe(true)
  })

  it('returns false for malformed stored hashes instead of throwing', async () => {
    const malformed = ['', 'plain-text', 'bcrypt$123$abc', 'scrypt$1$2$3$salt$', 'scrypt$$$$$']
    for (const value of malformed) {
      await expect(verifyPassword('demo1234', value)).resolves.toBe(false)
    }
  })
})
