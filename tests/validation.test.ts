import { describe, expect, it } from 'vitest'
import { loginSchema, registerSchema } from '../server/utils/validation'

describe('loginSchema', () => {
  it('trims the identifier and defaults remember to false', () => {
    const result = loginSchema.parse({ identifier: '  demo@pfoboard.th  ', password: 'secret' })

    expect(result).toEqual({
      identifier: 'demo@pfoboard.th',
      password: 'secret',
      remember: false,
    })
  })

  it('returns Thai validation messages for missing credentials', () => {
    const empty = loginSchema.safeParse({ identifier: '', password: '' })
    expect(empty.success).toBe(false)
    expect(empty.error?.issues.map((issue) => issue.message)).toEqual([
      'กรุณากรอกอีเมลหรือชื่อผู้ใช้',
      'กรุณากรอกรหัสผ่าน',
    ])

    const missing = loginSchema.safeParse({})
    expect(missing.success).toBe(false)
    expect(missing.error?.issues.map((issue) => issue.message)).toEqual([
      'กรุณากรอกอีเมลหรือชื่อผู้ใช้',
      'กรุณากรอกรหัสผ่าน',
    ])
  })
})

describe('registerSchema', () => {
  it('normalizes username and email to lowercase', () => {
    const result = registerSchema.parse({
      username: '  Demo_Creator  ',
      email: 'Demo@PfoBoard.TH',
      password: 'password1',
      role: 'creator',
    })

    expect(result.username).toBe('demo_creator')
    expect(result.email).toBe('demo@pfoboard.th')
  })

  it.each([
    [{ username: 'ab', email: 'a@b.co', password: 'password1', role: 'client' }, 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร'],
    [{ username: 'bad name', email: 'a@b.co', password: 'password1', role: 'client' }, 'ชื่อผู้ใช้ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข และ _'],
    [{ username: 'valid_user', email: 'not-an-email', password: 'password1', role: 'client' }, 'รูปแบบอีเมลไม่ถูกต้อง'],
    [{ username: 'valid_user', email: 'a@b.co', password: 'short', role: 'client' }, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร'],
    [{ username: 'valid_user', email: 'a@b.co', password: 'password1', role: 'admin' }, 'กรุณาเลือกบทบาทของคุณ'],
  ])('rejects invalid registration input %#', (input, expectedMessage) => {
    const result = registerSchema.safeParse(input)

    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe(expectedMessage)
  })
})
