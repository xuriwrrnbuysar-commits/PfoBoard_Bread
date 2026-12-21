export type UserRole = 'creator' | 'client' | 'admin'

/** User shape that is safe to expose to the browser (no password hash). */
export interface AuthUser {
  id: string
  username: string
  email: string
  role: UserRole
  displayName: string
  avatarUrl: string | null
  bio: string | null
  createdAt: string
}

export interface AuthSessionResponse {
  user: AuthUser | null
}

export interface ForgotPasswordResponse {
  sent: true
  /** Present only when reset links are exposed for local/demo testing. */
  devResetUrl?: string
}

export interface ResetPasswordResponse {
  reset: true
}
