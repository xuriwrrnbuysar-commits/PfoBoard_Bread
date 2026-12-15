export default defineNuxtRouteMiddleware(async (to) => {
  const { user, fetchSession } = useAuth()

  if (!user.value) await fetchSession()

  if (!user.value) {
    return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  }

  if (user.value.role !== 'admin') {
    return navigateTo('/dashboard')
  }
})
