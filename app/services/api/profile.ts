/**
 * Profile API Service
 * Handles all profile-related API calls
 */

import type {
  UserDefinition,
  ProfileExtendedDefinition,
  ProfileUpdateRequest,
  ChangeEmailRequest,
  ChangePhoneRequest,
  ChangePasswordRequest,
  NotificationPreferenceDefinition,
  NotificationPreferenceItem,
  TwoFactorQrCodeResponse,
  KycDocumentDefinition,
  KycDocumentTypeDefinition,
} from '~/types/api/profile'
import { API_BASE } from '~/constants/api'

// Common fetch options for authenticated requests
const authFetchOptions = {
  credentials: 'include' as const,
}

export const profileApi = {
  // ============================================
  // Profile Data
  // ============================================

  /**
   * Get user profile
   */
  getProfile: () =>
    $fetch<UserDefinition>(`${API_BASE}/profile`, authFetchOptions),

  /**
   * Get extended profile with blockers and KYC status
   */
  getProfileExtended: () =>
    $fetch<ProfileExtendedDefinition>(`${API_BASE}/profile-extended`, authFetchOptions),

  /**
   * Update profile (smsNotificationEnabled)
   */
  updateProfile: (data: ProfileUpdateRequest) =>
    $fetch<UserDefinition>(`${API_BASE}/profile`, {
      ...authFetchOptions,
      method: 'PUT',
      body: data,
    }),

  // ============================================
  // Profile Updates
  // ============================================

  /**
   * Change email address
   */
  changeEmail: (data: ChangeEmailRequest) =>
    $fetch(`${API_BASE}/profile/change-email`, {
      ...authFetchOptions,
      method: 'POST',
      body: data,
    }),

  /**
   * Change phone number
   */
  changePhone: (data: ChangePhoneRequest) =>
    $fetch(`${API_BASE}/profile/change-phone`, {
      ...authFetchOptions,
      method: 'POST',
      body: data,
    }),

  /**
   * Change password
   */
  changePassword: (data: ChangePasswordRequest) =>
    $fetch(`${API_BASE}/profile/change-password`, {
      ...authFetchOptions,
      method: 'POST',
      body: data,
    }),

  // ============================================
  // Notification Preferences
  // ============================================

  /**
   * Get notification options/preferences list
   */
  getNotificationOptions: () =>
    $fetch<NotificationPreferenceDefinition[]>(
      `${API_BASE}/profile/notification-preferences/options`,
      authFetchOptions
    ),

  /**
   * Update notification preferences
   */
  updateNotificationPreferences: (preferences: NotificationPreferenceItem[]) =>
    $fetch(`${API_BASE}/profile/change/notification-preferences`, {
      ...authFetchOptions,
      method: 'POST',
      body: { preferences },
    }),

  // ============================================
  // Two-Factor Authentication
  // ============================================

  /**
   * Generate QR code for 2FA setup
   */
  generate2FAQrCode: () =>
    $fetch<TwoFactorQrCodeResponse>(`${API_BASE}/profile/two-factor/qr-code`, {
      ...authFetchOptions,
      method: 'POST',
    }),

  /**
   * Enable 2FA with verification code
   */
  enable2FA: (code: string) =>
    $fetch(`${API_BASE}/profile/two-factor/enable`, {
      ...authFetchOptions,
      method: 'PUT',
      body: { code },
    }),

  /**
   * Disable 2FA with verification code
   */
  disable2FA: (code: string) =>
    $fetch(`${API_BASE}/profile/two-factor`, {
      ...authFetchOptions,
      method: 'DELETE',
      body: { code },
    }),

  // ============================================
  // KYC Documents
  // ============================================

  /**
   * Get list of uploaded KYC documents
   */
  getDocuments: () =>
    $fetch<KycDocumentDefinition[]>(`${API_BASE}/profile/documents`, authFetchOptions),

  /**
   * Get available document types
   */
  getDocumentTypes: () =>
    $fetch<KycDocumentTypeDefinition[]>(`${API_BASE}/profile/documents/types`, authFetchOptions),

  /**
   * Upload a KYC document (multipart/form-data)
   */
  uploadDocument: (type: string, file: File) => {
    const formData = new FormData()
    formData.append('type', type)
    formData.append('file', file)
    return $fetch(`${API_BASE}/profile/documents`, {
      ...authFetchOptions,
      method: 'POST',
      body: formData,
    })
  },
}
