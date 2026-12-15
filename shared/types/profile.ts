export interface EditableProfile {
  username: string
  email: string
  role: 'creator' | 'client' | 'admin'
  displayName: string
  avatarUrl: string | null
  bio: string | null
  specialties: string
  available: boolean
  startingPrice: number
  responseTime: string
  joinedAt: string
}

export interface EditableProfileResponse {
  profile: EditableProfile
}
