export type PaymentMethod = 'promptpay' | 'card' | 'bank'

export type EscrowStatus = 'pending' | 'held' | 'released' | 'refunded'

export interface EscrowPayment {
  id: string
  code: string
  stage: number
  amount: number
  fee: number
  total: number
  method: PaymentMethod
  status: EscrowStatus
  paidAt: string | null
}

export interface CheckoutOrderInfo {
  id: string
  code: string
  title: string
  status: string
  stage: number
  totalStages: number
  viewerRole: 'creator' | 'client'
  creatorName: string
  creatorUsername: string
  creatorAvatarUrl: string | null
  coverImage: string
}

export interface CheckoutStageInfo {
  number: number
  title: string
  detail: string
  durationDays: number
  amount: number
  fee: number
  total: number
}

export interface CheckoutResponse {
  order: CheckoutOrderInfo
  stage: CheckoutStageInfo
  payment: EscrowPayment | null
}

export interface CheckoutPayResponse {
  payment: EscrowPayment
}
