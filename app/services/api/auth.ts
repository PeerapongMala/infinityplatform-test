/**
 * Auth API Service
 * Handles authentication API calls
 */

import type { LoginRequest, LoginDefinition, LoginResponse, TwoFactorCheckRequest, ForgotPasswordSendRequest, ForgotPasswordRestoreRequest } from '~/types/api/auth'
import { API_BASE, VAUTH_BASE } from '~/constants/api'

export const authApi = {
  /**
   * Login with email and password
   */
  login: (data: LoginRequest) =>
    $fetch<LoginResponse>(`${API_BASE}/login`, {
      method: 'POST',
      body: data,
      credentials: 'include',
    }),

  /**
   * Two-factor authentication verification
   */
  verifyTwoFactor: (data: TwoFactorCheckRequest) =>
    $fetch<LoginDefinition>(`${API_BASE}/2fa-check`, {
      method: 'POST',
      body: data,
      credentials: 'include',
    }),

  /**
   * Refresh access token
   */
  refreshToken: (token: string) =>
    $fetch<LoginDefinition>(`${API_BASE}/tokens/refresh`, {
      method: 'POST',
      body: { refreshToken: token },
      credentials: 'include',
    }),

  /**
   * Logout
   */
  logout: () =>
    $fetch(`${API_BASE}/logout`, {
      method: 'POST',
      credentials: 'include',
    }),

  /**
   * Send forgot password email (sends OTP/PIN to email)
   */
  forgotPasswordSend: (data: ForgotPasswordSendRequest) =>
    $fetch(`${API_BASE}/forgot-password-send`, {
      method: 'POST',
      body: data,
    }),

  /**
   * Restore password with PIN and new password
   * Uses /vauth/ proxy → /api/vauth/ endpoint which validates PIN before allowing reset
   */
  forgotPasswordRestore: (data: ForgotPasswordRestoreRequest) =>
    $fetch(`${VAUTH_BASE}/forgot-password-restore`, {
      method: 'POST',
      body: data,
    }),
}
