export interface ConversationItem {
  orderId: string
  orderCode: string
  orderTitle: string
  counterpartName: string
  counterpartUsername: string
  counterpartAvatarUrl: string | null
  lastMessage: string
  lastMessageAt: string | null
  unreadCount: number
}

export interface ConversationsResponse {
  conversations: ConversationItem[]
}

export interface ChatMessage {
  id: string
  body: string
  isMine: boolean
  senderName: string
  fileName: string
  mimeType: string
  sizeBytes: number
  downloadUrl: string
  createdAt: string
}

export interface MessagesResponse {
  orderId: string
  orderCode: string
  orderTitle: string
  counterpartName: string
  counterpartUsername: string
  counterpartAvatarUrl: string | null
  viewerRole: 'creator' | 'client'
  messages: ChatMessage[]
}
