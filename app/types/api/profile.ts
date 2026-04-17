/**
 * Profile API Types
 * Based on FXBO Client API schemas
 */

// ============================================
// User Profile Types
// ============================================

export interface UserDefinition {
  id: number | null
  cid: number | null
  firstName: string | null
  lastName: string | null
  email: string | null
  phone: string | null
  country: string | null
  language: string | null
  birthDate: string | null
  isVerified: boolean | null
  smsNotificationEnabled: boolean | null
  twoFactorAuthEnabled: boolean | null
  notificationPreferences: string[]
}

export interface ProfileBlockersDefinition {
  hasUploadConfigBlockers: boolean
  hasCompanyDocumentBlockers: boolean
  uploadConfigBlockers: number[]
}

export interface ProfileExtendedDefinition {
  user: UserDefinition
  blockers: ProfileBlockersDefinition
  kycProviders: KycProviderStatus[]
  configurations?: { changeEmailVerification: boolean } | null
}

export interface KycProviderStatus {
  provider: string
  status: 'pending' | 'approved' | 'rejected' | 'not_started'
  message: string | null
}

// ============================================
// Notification Preferences Types
// ============================================

export interface NotificationPreferenceDefinition {
  title: string | null
  key: string | null
  description: string | null
  defaultValue: boolean | null
}

export interface NotificationPreferenceItem {
  key: string
  value: boolean
}

// ============================================
// Request/Response Types
// ============================================

export interface ProfileUpdateRequest {
  smsNotificationEnabled?: boolean
}

export interface ChangeEmailRequest {
  email: string
  reason: string
  pin: string
  newEmailPin?: string
}

export interface ChangePhoneRequest {
  phone: string
  pin: string
}

export interface ChangePasswordRequest {
  oldPassword: string
  newPassword: string
}

export interface UpdateNotificationPreferencesRequest {
  preferences: NotificationPreferenceItem[]
}

// ============================================
// Two-Factor Authentication Types
// ============================================

export interface TwoFactorQrCodeResponse {
  url: string
  manualCode: string
}

export interface Enable2FARequest {
  code: string
}

export interface Disable2FARequest {
  code: string
}

// ============================================
// UI Mapped Types (for components)
// ============================================

export interface ProfileStatus {
  label: string
  value: string
  approved: boolean
}

export interface PersonalDetails {
  firstName: string
  lastName: string
  clientId: string
  dateOfBirth: string
  password: string
  email: string
  mobileNumber: string
  language: string
  country: string
}

export interface NotificationItem {
  id: string
  label: string
  enabled: boolean
}

export interface SecurityOption {
  id: string
  label: string
  enabled: boolean
}

// ============================================
// KYC Document Types
// ============================================

export interface KycDocumentTypeDefinition {
  id: string
  name: string
  description: string | null
}

export interface KycDocumentDefinition {
  id: number
  type: string
  typeName: string
  fileName: string
  status: 'pending' | 'approved' | 'rejected' | 'not_started'
  message: string | null
  uploadedAt: string
}

export interface UploadDocumentRequest {
  type: string
  file: File
}

// ============================================
// KYC Sumsub Types
// ============================================

export interface SumsubAccessTokenResponse {
  token: string
}
