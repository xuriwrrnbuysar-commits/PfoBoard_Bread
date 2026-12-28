import { describe, expect, it } from 'vitest'
import { getApiErrorMessage } from '../app/utils/api-error'

describe('getApiErrorMessage', () => {
  it('prefers data.statusMessage, then data.message, then statusMessage', () => {
    expect(getApiErrorMessage({ data: { statusMessage: 'ข้อมูลไม่ถูกต้อง', message: 'x' } })).toBe(
      'ข้อมูลไม่ถูกต้อง',
    )
    expect(getApiErrorMessage({ data: { message: 'ข้อความจากเซิร์ฟเวอร์' } })).toBe(
      'ข้อความจากเซิร์ฟเวอร์',
    )
    expect(getApiErrorMessage({ statusMessage: 'ไม่พบรายการ' })).toBe('ไม่พบรายการ')
    expect(getApiErrorMessage({ message: 'โปรดลองใหม่' })).toBe('โปรดลองใหม่')
  })

  it('falls back for missing or technical messages', () => {
    const fallback = 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง'
    expect(getApiErrorMessage(null)).toBe(fallback)
    expect(getApiErrorMessage({})).toBe(fallback)
    expect(getApiErrorMessage({ message: 'Fetch Error' })).toBe(fallback)
    expect(getApiErrorMessage({ data: { message: '[GET] "/api/test": 500' } })).toBe(fallback)
    expect(getApiErrorMessage(undefined, 'ข้อความสำรอง')).toBe('ข้อความสำรอง')
  })
})
