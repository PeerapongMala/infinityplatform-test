/**
 * Profile Composable
 * State management and API calls for profile data
 */

import type {
  UserDefinition,
  ProfileExtendedDefinition,
  NotificationPreferenceDefinition,
  ProfileStatus,
  PersonalDetails,
  NotificationItem,
  SecurityOption,
} from '~/types/api/profile'
import { API_BASE } from '~/constants/api'

// ============================================
// Composable
// ============================================

export function useProfile() {
  // Get auth token for API calls
  const { accessToken } = useAuth()

  // Helper: fetch with Authorization header
  const authFetch = <T>(url: string, options: Record<string, unknown> = {}) => {
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string> || {}),
    }
    if (accessToken.value) {
      headers['Authorization'] = `Bearer ${accessToken.value}`
    }
    return $fetch<T>(url, { ...options, headers })
  }

  // State (shared across all components via useState)
  const user = useState<UserDefinition | null>('profile:user', () => null)
  const profileExtended = useState<ProfileExtendedDefinition | null>('profile:extended', () => null)
  const notificationOptions = useState<NotificationPreferenceDefinition[]>('profile:notificationOptions', () => [])
  const kycLocalApproved = useState<boolean>('profile:kycLocalApproved', () => false)
  const loading = ref(false)
  const error = ref<string | null>(null)

  // ============================================
  // Computed - Map API data to UI components
  // ============================================

  /**
   * Email change pending state (persisted in cookie)
   * Cookie stores the original email at time of change request.
   * If current email differs from stored email, the change completed → clear cookie.
   */
  const emailPendingCookie = useCookie<string | null>('cnx:emailPending', { maxAge: 30 * 24 * 60 * 60, default: () => null })

  const emailChangePending = computed(() => {
    const stored = emailPendingCookie.value
    if (!stored) return false
    // If current email differs from the stored original email, change completed
    if (user.value?.email && user.value.email !== stored) {
      return false
    }
    return true
  })

  // Clear cookie when email actually changes (watch separately to avoid side effects in computed)
  watch(() => user.value?.email, (newEmail) => {
    if (newEmail && emailPendingCookie.value && newEmail !== emailPendingCookie.value) {
      emailPendingCookie.value = null
    }
  })

  const setEmailChangePending = () => {
    if (user.value?.email) {
      emailPendingCookie.value = user.value.email
    }
  }

  /**
   * Mobile change pending state (persisted in cookie)
   */
  const mobilePendingCookie = useCookie<string | null>('cnx:mobilePending', { maxAge: 30 * 24 * 60 * 60, default: () => null })

  const mobileChangePending = computed(() => {
    const stored = mobilePendingCookie.value
    if (!stored) return false
    if (user.value?.phone && user.value.phone !== stored) {
      return false
    }
    return true
  })

  watch(() => user.value?.phone, (newPhone) => {
    if (newPhone && mobilePendingCookie.value && newPhone !== mobilePendingCookie.value) {
      mobilePendingCookie.value = null
    }
  })

  const setMobileChangePending = () => {
    if (user.value?.phone) {
      mobilePendingCookie.value = user.value.phone
    }
  }

  const isKycApproved = computed(() => {
    if (kycLocalApproved.value) return true
    return user.value?.isVerified === true
  })

  const setKycLocalApproved = (value: boolean) => {
    kycLocalApproved.value = value
  }

  const profileStatuses = computed<ProfileStatus[]>(() => {
    if (!user.value) return []

    const kycStatus = profileExtended.value?.kycProviders?.[0]?.status
    // Handle blockers - may be array or object
    const blockers = profileExtended.value?.blockers
    const hasPaymentBlocker = Array.isArray(blockers)
      ? blockers.some(b => b.type === 'payment_details')
      : false

    return [
      {
        label: 'KYC status',
        value: kycStatus === 'approved' ? 'Approved' : 'Pending',
        approved: kycStatus === 'approved',
      },
      {
        label: 'Payment Details',
        value: hasPaymentBlocker ? 'Pending' : 'Approved',
        approved: !hasPaymentBlocker,
      },
      {
        label: '2FA Authentication',
        value: user.value.twoFactorAuthEnabled ? 'Enabled' : 'Not Enable',
        approved: user.value.twoFactorAuthEnabled ?? false,
      },
    ]
  })

  /**
   * Personal details for ProfilePersonalDetails component
   */
  const personalDetails = computed<PersonalDetails>(() => {
    if (!user.value) {
      return {
        firstName: '',
        lastName: '',
        clientId: '',
        dateOfBirth: '',
        password: '*************',
        email: '',
        mobileNumber: '',
        language: '',
        country: '',
      }
    }

    // Format birthDate from ISO to DD-MM-YYYY
    let formattedDate = ''
    if (user.value.birthDate) {
      const date = new Date(user.value.birthDate)
      const day = String(date.getDate()).padStart(2, '0')
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const year = date.getFullYear()
      formattedDate = `${day}-${month}-${year}`
    }

    return {
      firstName: user.value.firstName ?? '',
      lastName: user.value.lastName ?? '',
      clientId: String(user.value.cid ?? ''),
      dateOfBirth: formattedDate,
      password: '*************',
      email: user.value.email ?? '',
      mobileNumber: user.value.phone ?? '',
      language: user.value.language ?? '',
      country: user.value.country ?? '',
    }
  })

  /**
   * Notification items for ProfileNotificationPreferences component
   */
  const notificationItems = computed<NotificationItem[]>(() => {
    const userPrefs = Array.isArray(user.value?.notificationPreferences)
      ? user.value.notificationPreferences
      : null

    return notificationOptions.value.map(option => ({
      id: option.key ?? '',
      label: option.title ?? '',
      enabled: userPrefs
        ? userPrefs.includes(option.key ?? '')
        : (option.defaultValue ?? true),
    }))
  })

  /**
   * Security options for ProfileSecurity component
   */
  const securityOptions = computed<SecurityOption[]>(() => {
    if (!user.value) return []

    return [
      {
        id: 'smsNotifications',
        label: 'SMS Notifications',
        enabled: user.value.smsNotificationEnabled ?? false,
      },
      {
        id: 'twoFactorAuth',
        label: 'Two-Factor Authentication',
        enabled: user.value.twoFactorAuthEnabled ?? false,
      },
    ]
  })

  // ============================================
  // Actions
  // ============================================

  /**
   * Fetch user profile (basic)
   */
  const fetchProfile = async () => {
    loading.value = true
    error.value = null

    try {
      user.value = await authFetch<UserDefinition>(`${API_BASE}/profile`)
    }
    catch (e: any) {
      error.value = e?.data?.message || e?.message || 'Failed to load profile'
      throw e
    }
    finally {
      loading.value = false
    }
  }

  /**
   * Fetch extended profile (with blockers and KYC)
   */
  const fetchProfileExtended = async () => {
    loading.value = true
    error.value = null

    try {
      profileExtended.value = await authFetch<ProfileExtendedDefinition>(`${API_BASE}/profile-extended`)
      user.value = profileExtended.value.user
    }
    catch (e: any) {
      error.value = e?.data?.message || e?.message || 'Failed to load profile'
      throw e
    }
    finally {
      loading.value = false
    }
  }

  /**
   * Fetch notification options
   */
  const fetchNotificationOptions = async () => {
    try {
      notificationOptions.value = await authFetch<NotificationPreferenceDefinition[]>(
        `${API_BASE}/profile/notification-preferences/options`
      )
    }
    catch (e: any) {
      error.value = e?.data?.message || e?.message || 'Failed to load notification options'
      throw e
    }
  }

  /**
   * Toggle SMS notifications
   */
  const toggleSmsNotification = async (enabled: boolean) => {
    if (!user.value) return

    try {
      await authFetch(`${API_BASE}/profile`, {
        method: 'PUT',
        body: { smsNotificationEnabled: enabled },
      })
      user.value.smsNotificationEnabled = enabled
    }
    catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to update SMS notification'
    }
  }

  /**
   * Toggle 2FA (basic toggle - no QR code flow)
   */
  const toggle2FA = async (enabled: boolean, _code?: string) => {
    if (!user.value) return

    const previousValue = user.value.twoFactorAuthEnabled
    user.value.twoFactorAuthEnabled = enabled

    try {
      // Enabling/disabling 2FA requires a verification code from the authenticator app.
      // This toggle only reflects the local state. The actual API call is handled
      // by the dedicated 2FA page (/profile/two-factor-authentication).
    }
    catch (e) {
      // Rollback on error
      user.value.twoFactorAuthEnabled = previousValue
      error.value = e instanceof Error ? e.message : 'Failed to update 2FA'
    }
  }

  /**
   * Save notification preferences
   */
  const saveNotificationPreferences = async (items: NotificationItem[]) => {
    try {
      await authFetch(`${API_BASE}/profile/change/notification-preferences`, {
        method: 'POST',
        body: { preferences: items.map(item => ({ key: item.id, value: item.enabled })) },
      })
    }
    catch (e: any) {
      error.value = e?.data?.message || e?.message || 'Failed to save notification preferences'
    }
  }

  /**
   * Handle security toggle from component
   */
  const handleSecurityToggle = async (id: string, value: boolean) => {
    if (id === 'smsNotifications') {
      await toggleSmsNotification(value)
    }
    else if (id === 'twoFactorAuth') {
      await toggle2FA(value)
    }
  }

  /**
   * Fetch Sumsub access token for WebSDK
   */
  const fetchSumsubAccessToken = async (): Promise<string> => {
    const response = await authFetch<{ token: string }>(`${API_BASE}/kyc/sumsub/access-token`)
    return response.token
  }

  /**
   * Initialize profile data
   */
  const initProfile = async () => {
    await Promise.allSettled([
      fetchProfileExtended(),
      fetchNotificationOptions(),
    ])
  }

  return {
    // State
    user,
    profileExtended,
    notificationOptions,
    loading,
    error,

    // Computed (UI-ready data)
    isKycApproved,
    setKycLocalApproved,
    profileStatuses,
    personalDetails,
    notificationItems,
    securityOptions,
    emailChangePending,
    setEmailChangePending,
    mobileChangePending,
    setMobileChangePending,

    // Actions
    fetchProfile,
    fetchProfileExtended,
    fetchNotificationOptions,
    toggleSmsNotification,
    toggle2FA,
    handleSecurityToggle,
    saveNotificationPreferences,
    fetchSumsubAccessToken,
    initProfile,
  }
}
