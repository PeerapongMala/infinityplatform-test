/**
 * Challenge API utility — server-side token management with cache + auto-refresh
 */

let cachedToken: string | null = null

async function getToken(): Promise<string> {
  if (cachedToken) return cachedToken

  const config = useRuntimeConfig()
  const { challengeApiUrl, challengeClientId, challengeClientSecret } = config

  const res = await $fetch<{ code: number; data: { access_token: string }; msg: string }>(
    `${challengeApiUrl}/api/external/auth/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { client_id: challengeClientId, client_secret: challengeClientSecret },
    },
  )

  cachedToken = res.data?.access_token
  if (!cachedToken) {
    throw new Error('[Challenge API] Failed to get token from auth response')
  }
  return cachedToken
}

function clearToken() {
  cachedToken = null
}

/**
 * Fetch from Challenge API with automatic token management.
 * On 401, refreshes token and retries once.
 */
export async function challengeApiFetch<T>(
  path: string,
  userId: number,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const config = useRuntimeConfig()
  const baseUrl = config.challengeApiUrl

  const doFetch = async (token: string): Promise<T> => {
    const url = `${baseUrl}${path}${path.includes('?') ? '&' : '?'}user_id=${userId}`
    return $fetch<T>(url, {
      method: (options.method as any) || 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: options.body as Record<string, any> | undefined,
    }) as Promise<T>
  }

  const token = await getToken()
  try {
    return await doFetch(token)
  }
  catch (err: any) {
    // On 401 — clear cache, get new token, retry once
    if (err?.response?.status === 401 || err?.statusCode === 401) {
      clearToken()
      const newToken = await getToken()
      return await doFetch(newToken)
    }
    throw err
  }
}

/**
 * Get authenticated user_id from their bearer token via the FXBO profile API.
 * Uses `id` (FXBO user ID) — this is what external APIs (Challenge, Stackup) expect.
 */
export async function resolveUserId(authHeader: string): Promise<number> {
  const config = useRuntimeConfig()
  const profile = await $fetch<{ id: number }>(`${config.apiBaseUrl}/client-api/profile`, {
    headers: { Authorization: authHeader },
  })

  if (!profile?.id) {
    throw createError({ statusCode: 401, message: 'Invalid token' })
  }

  return profile.id
}
