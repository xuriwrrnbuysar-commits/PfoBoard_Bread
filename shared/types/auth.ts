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
  emailVerified: boolean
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

export interface RegisterResponse {
  user: AuthUser
  verificationSent: boolean
  /** Present only when verification links are exposed for local/demo testing. */
  devVerifyUrl?: string
}

export interface VerifyEmailResponse {
  verified: true
  email: string
}

export interface ResendVerificationResponse {
  sent: boolean
  /** Present only when verification links are exposed for local/demo testing. */
  devVerifyUrl?: string
}

export interface ChangeEmailResponse {
  email: string
  emailVerified: false
  verificationSent: boolean
  /** Present only when verification links are exposed for local/demo testing. */
  devVerifyUrl?: string
}
