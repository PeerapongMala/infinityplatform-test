/**
 * Authenticated API fetch utility
 * Automatically adds Authorization header and handles token refresh on 401
 */

import type { FetchOptions } from 'ofetch'

/** Typed fetch function — used by service factories to receive authFetch */
export type AuthFetchFn = <T>(url: string, options?: FetchOptions) => Promise<T>

/**
 * Create authenticated fetch with Authorization header
 * Auto-refreshes token on 401 and retries the request once
 */
export function useAuthFetch() {
  const { accessToken, refreshAccessToken, clearAuth } = useAuth()

  const authFetch = async <T>(url: string, options: FetchOptions = {}): Promise<T> => {
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string> || {}),
    }

    // Add Authorization header if token exists
    if (accessToken.value) {
      headers['Authorization'] = `Bearer ${accessToken.value}`
    }

    try {
      return await $fetch<T>(url, {
        ...options,
        headers,
        credentials: 'include',
      } as any) as T
    }
    catch (e: unknown) {
      const status = (e as { statusCode?: number })?.statusCode
        || (e as { response?: { status?: number } })?.response?.status

      // If 401, try to refresh token and retry once
      if (status === 401) {
        const refreshed = await refreshAccessToken()

        if (refreshed) {
          // Retry with new token
          headers['Authorization'] = `Bearer ${accessToken.value}`
          return await $fetch<T>(url, {
            ...options,
            headers,
            credentials: 'include',
          } as any) as T
        }

        // Refresh failed — redirect to login
        clearAuth()
        navigateTo('/login')
      }

      throw e
    }
  }

  return { authFetch }
}
