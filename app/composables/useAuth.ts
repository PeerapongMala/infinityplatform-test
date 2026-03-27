/**
 * Auth Composable
 * State management for authentication with token refresh support
 */

import { authApi } from '~/services/api/auth'
import type { LoginDefinition, ClientInfo } from '~/types/api/auth'
import { isTwoFactorResponse } from '~/types/api/auth'

// Cookie name for persistent refresh token
const REFRESH_TOKEN_COOKIE = 'cnx:refreshToken'

export function useAuth() {
  // State - use useState for SSR compatibility
  const accessToken = useState<string | null>('auth:accessToken', () => null)
  const refreshToken = useState<string | null>('auth:refreshToken', () => null)
  const client = useState<ClientInfo | null>('auth:client', () => null)
  const twoFactorToken = useState<string | null>('auth:twoFactorToken', () => null)
  const twoFactorRememberMe = useState<boolean>('auth:rememberMe', () => false)
  const isAuthenticated = computed(() => !!accessToken.value)
  const loading = ref(false)
  const error = ref<string | null>(null)

  // Persistent cookie for refresh token (survives browser close when "Remember Me" is on)
  const refreshTokenCookie = useCookie(REFRESH_TOKEN_COOKIE, {
    maxAge: 5 * 24 * 60 * 60, // 5 days
    sameSite: 'lax',
    secure: true,
  })

  // Session cookie for refresh token (cleared when browser closes)
  const sessionRefreshCookie = useCookie('cnx:sessionRefreshToken', {
    sameSite: 'lax',
    secure: true,
    // No maxAge = session cookie — browser ปิดแล้วหาย
  })

  /**
   * Login with email and password
   */
  const login = async (email: string, password: string, rememberMe = true) => {
    loading.value = true
    error.value = null

    try {
      const response = await authApi.login({ email, password, rememberMe })

      if (isTwoFactorResponse(response)) {
        twoFactorToken.value = response.twoFactorToken
        twoFactorRememberMe.value = rememberMe
        const err = new Error('TWO_FACTOR_REQUIRED')
        ;(err as any).twoFactorRequired = true
        throw err
      }

      setAuthData(response, rememberMe)
      return response
    }
    catch (e) {
      if ((e as any)?.twoFactorRequired) throw e
      error.value = e instanceof Error ? e.message : 'Login failed'
      throw e
    }
    finally {
      loading.value = false
    }
  }

  /**
   * Set auth data from login response
   */
  const setAuthData = (data: LoginDefinition, persist = true) => {
    accessToken.value = data.accessToken
    refreshToken.value = data.refreshToken
    client.value = data.client

    if (data.refreshToken) {
      if (persist) {
        // Remember Me ON → 30-day cookie (survives browser close)
        refreshTokenCookie.value = data.refreshToken
        sessionRefreshCookie.value = null
      } else {
        // Remember Me OFF → session cookie (cleared on browser close, survives refresh)
        sessionRefreshCookie.value = data.refreshToken
        refreshTokenCookie.value = null
      }
    }
  }

  /**
   * Clear auth data
   */
  const clearAuth = () => {
    accessToken.value = null
    refreshToken.value = null
    client.value = null
    refreshTokenCookie.value = null
    sessionRefreshCookie.value = null
  }

  /**
   * Clear two-factor authentication state
   */
  const clearTwoFactorState = () => {
    twoFactorToken.value = null
    twoFactorRememberMe.value = false
  }

  /**
   * Refresh access token using stored refresh token
   * Returns true if refresh succeeded, false otherwise
   */
  let refreshPromise: Promise<boolean> | null = null

  const refreshAccessToken = async (): Promise<boolean> => {
    // Prevent multiple simultaneous refresh calls
    if (refreshPromise) return refreshPromise

    refreshPromise = (async () => {
      const token = refreshToken.value || refreshTokenCookie.value
      if (!token) return false

      try {
        const response = await authApi.refreshToken(token)
        setAuthData(response)
        return true
      }
      catch {
        // Refresh failed — token expired or invalid
        clearAuth()
        return false
      }
      finally {
        refreshPromise = null
      }
    })()

    return refreshPromise
  }

  /**
   * Try to restore session from stored refresh token (on app init)
   */
  const tryRestoreSession = async (): Promise<boolean> => {
    if (accessToken.value) return true // Already authenticated

    // Check both persistent (Remember Me) and session cookies
    const storedToken = refreshTokenCookie.value || sessionRefreshCookie.value
    if (!storedToken) return false

    refreshToken.value = storedToken
    return await refreshAccessToken()
  }

  /**
   * Logout
   */
  const logout = async () => {
    try {
      await authApi.logout()
    }
    catch {
      // Ignore logout errors
    }
    finally {
      clearAuth()
      clearNuxtState('accounts')
      await navigateTo('/login')
    }
  }

  /**
   * Get authorization header
   */
  const getAuthHeader = () => {
    if (!accessToken.value) return {}
    return { Authorization: `Bearer ${accessToken.value}` }
  }

  return {
    // State
    accessToken,
    refreshToken,
    client,
    isAuthenticated,
    loading,
    error,
    twoFactorToken,
    twoFactorRememberMe,

    // Actions
    login,
    logout,
    setAuthData,
    clearAuth,
    clearTwoFactorState,
    getAuthHeader,
    refreshAccessToken,
    tryRestoreSession,
  }
}
