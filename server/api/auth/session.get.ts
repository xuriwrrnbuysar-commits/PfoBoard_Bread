import { setHeader } from 'h3'
import { getCurrentUser, toPublicUser } from '../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(event)

  // Prevent shared caches / bfcache from serving one user's session to another.
  setHeader(event, 'Cache-Control', 'no-store, private')

  return { user: user ? toPublicUser(user) : null }
})
