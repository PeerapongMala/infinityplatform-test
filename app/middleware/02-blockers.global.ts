/**
 * Global middleware: check profile blockers
 * Order: 1. Accept Documents → 2. Questionnaire → 3. (KYC handled in component)
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const skipPaths = [
    '/login',
    '/register',
    '/forgot-password',
    '/2fa',
    '/profile/questionnaire',
    '/profile/accept-documents',
    '/profile/two-factor-authentication',
  ]
  if (skipPaths.some(p => to.path.startsWith(p))) return

  const { isAuthenticated } = useAuth()
  if (!isAuthenticated.value) return

  const { profileExtended, fetchProfileExtended } = useProfile()

  if (!profileExtended.value) {
    await fetchProfileExtended().catch(() => {})
  }

  const blockers = profileExtended.value?.blockers

  // 1. Accept documents first
  if (blockers?.hasCompanyDocumentBlockers) {
    return navigateTo('/profile/accept-documents')
  }

  // 2. Questionnaire second
  if (blockers?.hasUploadConfigBlockers && (blockers.uploadConfigBlockers?.length ?? 0) > 0) {
    return navigateTo('/profile/questionnaire')
  }
})
