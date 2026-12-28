export const ESCROW_FEE_RATE = 0.03

export function calcEscrowFee(amount: number): number {
  return Math.round(amount * ESCROW_FEE_RATE)
}

export function escrowCode(): string {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `ESC-${stamp}-${Math.floor(Math.random() * 9000 + 1000)}`
}
