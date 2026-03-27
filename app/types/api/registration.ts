/**
 * Registration API Types
 * Based on FXBO Client API schemas
 */

export interface RegistrationRequest {
  firstName: string
  lastName: string
  middleName?: string
  email: string
  password: { first: string; second: string }
  country: string
  nationality?: string
  phone: string
  birthDate: string
  city: string
  language?: string
  corporate: boolean
  clientType?: 'Individual' | 'Corporate'
  partnerId?: number
  referralLinkId?: number
  utmParams?: string
}

export interface RegistrationResponse {
  registrationToken: string | null
  refreshToken: string | null
  flow: string
  flowDescription: string
  id: number | null
  cid: number | null
  token: string | null
  email: string | null
  firstName: string | null
  lastName: string | null
  country: string | null
  emailVerified: boolean
  clientType: string | null
}

export interface SendPinByTokenRequest {
  token: string
}

export interface ConfirmByTokenRequest {
  token: string
  pin: string
  mobilePin?: string
  rememberMe?: boolean
}

export interface RegistrationResultDefinition {
  result: boolean
  message: string
  data: string
}
