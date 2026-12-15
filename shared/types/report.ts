export type ReportTargetType = 'user' | 'portfolio' | 'service' | 'message'

export interface BlockedUserItem {
  id: string
  username: string
  displayName: string
  avatarUrl: string | null
  blockedAt: string
}

export interface BlocksResponse {
  blocks: BlockedUserItem[]
}

export interface BlockCreateResponse {
  id: string
  username: string
}
