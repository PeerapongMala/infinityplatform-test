/**
 * Forgot Password Get Email Server Route
 * Fetches user email by ID for link-based password reset
 *
 * POST /api/vauth/forgot-password-get-email
 * Body: { id: string }
 * Returns: { success: true, email: string }
 */
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const body = await readBody(event)

  if (!body.id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'User ID is required',
    })
  }

  try {
    const response = await $fetch<{ email: string }>(`${config.apiBaseUrl}/rest/users/${body.id}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${config.apiAuthToken}`,
      },
      query: {
        version: '1.0.0',
      },
    })

    return {
      success: true,
      email: response.email,
    }
  }
  catch (error: any) {
    if (error.statusCode === 404) {
      throw createError({
        statusCode: 404,
        statusMessage: 'User not found. Please check your reset link.',
      })
    }

    throw createError({
      statusCode: 400,
      statusMessage: 'Unable to fetch user information. Please request a new password reset.',
    })
  }
})
