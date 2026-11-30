export default defineNuxtRouteMiddleware(async () => {
  const { user, fetchSession } = useAuth()

  if (!user.value) await fetchSession()

  if (user.value) {
    return navigateTo('/')
  }
})
