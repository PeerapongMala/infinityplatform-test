/**
 * Forgot Password Restore Server Route
 * Proxies to backend /client-api/forgot-password-restore
 *
 * POST /api/vauth/forgot-password-restore
 * Body: { pin, email, password }
 */
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const body = await readBody(event)

  const targetUrl = `${config.apiBaseUrl}/client-api/forgot-password-restore`

  try {
    const response = await $fetch.raw(targetUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body,
      ignoreResponseError: true,
    })

    // If backend returned an error status, throw it so client $fetch sees the error
    if (response.status >= 400) {
      throw createError({
        statusCode: response.status,
        data: response._data,
      })
    }

    return response._data
  } catch (error: any) {
    if (error.statusCode && error.data) {
      throw error
    }
    console.error('[ForgotPasswordRestore Error]', error.message)
    throw createError({
      statusCode: 502,
      statusMessage: error.message || 'Bad Gateway',
    })
  }
})
