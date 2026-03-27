export default defineNuxtRouteMiddleware(async () => {
  const { isAuthenticated, tryRestoreSession } = useAuth()

  if (isAuthenticated.value) return

  const restored = await tryRestoreSession()
  if (!restored) {
    return navigateTo('/login')
  }
})
