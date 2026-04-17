/**
 * Auth API Types
 * Based on FXBO Client API schemas
 */

export interface LoginRequest {
  email: string
  password: string
  rememberMe?: boolean
  trustedDeviceToken?: string
}

export interface LoginDefinition {
  accessToken: string
  refreshToken: string
  trustedDeviceToken?: string | null
  exp: number
  expDate: string
  refreshExpDate: string
  client: ClientInfo
}

export interface ClientInfo {
  id: number
  cid: number
  firstName: string
  lastName: string
  email: string
}

export interface TwoFactorDefinition {
  login: boolean
  complete: boolean
  error: string
  message: string
  twoFactorToken: string | null
}

export type LoginResponse = LoginDefinition | TwoFactorDefinition

export function isTwoFactorResponse(r: LoginResponse): r is TwoFactorDefinition {
  return 'twoFactorToken' in r && !('accessToken' in r)
}

export interface TwoFactorCheckRequest {
  _auth_code: string
  twoFactorToken: string
  _trusted?: 'on'
  rememberMe?: boolean
}

export interface ForgotPasswordSendRequest {
  email: string
  host?: string
}

export interface ForgotPasswordRestoreRequest {
  email: string
  pin: string
  password: string
}
