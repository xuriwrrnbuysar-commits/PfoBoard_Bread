import type { AuthUser } from '#shared/types/auth'

interface LoginPayload {
  identifier: string
  password: string
  remember: boolean
}

interface RegisterPayload {
  username: string
  email: string
  password: string
  role: 'creator' | 'client'
  acceptTerms: boolean
}

export function useAuth() {
  const user = useState<AuthUser | null>('auth.user', () => null)
  const pending = useState<boolean>('auth.pending', () => false)
  const fetched = useState<boolean>('auth.fetched', () => false)

  async function fetchSession(force = false): Promise<AuthUser | null> {
    if (fetched.value && !force) return user.value

    pending.value = true
    try {
      const requestFetch = import.meta.server ? useRequestFetch() : $fetch
      const data = await requestFetch<{ user: AuthUser | null }>('/api/auth/session', {
        headers: { 'cache-control': 'no-cache' },
      })
      user.value = data.user
      fetched.value = true
    } catch {
      user.value = null
    } finally {
      pending.value = false
    }

    return user.value
  }

  async function login(payload: LoginPayload): Promise<AuthUser> {
    const data = await $fetch<{ user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: payload,
    })
    user.value = data.user
    fetched.value = true
    return data.user
  }

  async function register(payload: RegisterPayload): Promise<AuthUser> {
    const data = await $fetch<{ user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: payload,
    })
    user.value = data.user
    fetched.value = true
    return data.user
  }

  async function logout(): Promise<void> {
    try {
      await $fetch('/api/auth/logout', { method: 'POST' })
    } finally {
      user.value = null
      fetched.value = true
    }
  }

  return {
    user,
    pending,
    isLoggedIn: computed(() => Boolean(user.value)),
    fetchSession,
    login,
    register,
    logout,
  }
}
