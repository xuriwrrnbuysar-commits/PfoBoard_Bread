export interface NotificationItem {
  id: string
  type: string
  title: string
  body: string
  link: string
  isRead: boolean
  createdAt: string
}

export type TransactionStatus = 'pending' | 'success' | 'refunded'

export interface TransactionItem {
  id: string
  code: string
  orderCode: string
  label: string
  amount: number
  status: TransactionStatus
  createdAt: string
}

export interface NotificationsResponse {
  notifications: NotificationItem[]
  transactions: TransactionItem[]
  unreadCount: number
}
