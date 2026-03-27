/**
 * Auth Init Plugin (client-only)
 * Restores session from refresh token cookie on app startup
 */
export default defineNuxtPlugin(async () => {
  const { tryRestoreSession } = useAuth()
  await tryRestoreSession()
})
