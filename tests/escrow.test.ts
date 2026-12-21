import { describe, expect, it } from 'vitest'
import { calcEscrowFee, escrowCode } from '../server/utils/escrow'

describe('calcEscrowFee', () => {
  it('charges a rounded 3% fee', () => {
    expect(calcEscrowFee(1000)).toBe(30)
    expect(calcEscrowFee(1500)).toBe(45)
    expect(calcEscrowFee(999)).toBe(30)
    expect(calcEscrowFee(0)).toBe(0)
  })
})

describe('escrowCode', () => {
  it('formats a code with the current date and four random digits', () => {
    expect(escrowCode()).toMatch(/^ESC-\d{8}-\d{4}$/)
  })
})
