/**
 * Registration Composable
 * State management for the multi-step registration flow
 */

import { registrationApi } from '~/services/api/registration'
import type { RegistrationRequest, RegistrationResponse } from '~/types/api/registration'

export function useRegistration() {
  // Shared state across steps (SSR-safe)
  const registrationToken = useState<string | null>('registration:token', () => null)
  const registrationResponse = useState<RegistrationResponse | null>('registration:response', () => null)

  // Transient state
  const loading = ref(false)
  const error = ref<string | null>(null)

  /**
   * Register a new user (PUT /registration)
   * Returns cached response if already registered (prevents duplicate on Back + re-submit)
   */
  const register = async (data: RegistrationRequest) => {
    if (registrationToken.value && registrationResponse.value) {
      return registrationResponse.value
    }

    loading.value = true
    error.value = null

    try {
      const response = await registrationApi.register(data)
      registrationToken.value = response.registrationToken || response.token
      registrationResponse.value = response
      return response
    } catch (e: any) {
      error.value = useNuxtApp().$i18n.t('register.registerError')
      throw e
    } finally {
      loading.value = false
    }
  }

  /**
   * Send PIN to user's email (POST /send-pin-by-token)
   */
  const sendPin = async () => {
    if (!registrationToken.value) {
      throw new Error('No registration token available')
    }

    loading.value = true
    error.value = null

    try {
      const response = await registrationApi.sendPinByToken({ token: registrationToken.value })
      return response
    } catch (e: any) {
      error.value = useNuxtApp().$i18n.t('register.resendPinError')
      throw e
    } finally {
      loading.value = false
    }
  }

  /**
   * Confirm PIN (POST /confirmation-by-token)
   */
  const confirmPin = async (pin: string) => {
    if (!registrationToken.value) {
      throw new Error('No registration token available')
    }

    loading.value = true
    error.value = null

    try {
      const response = await registrationApi.confirmByToken({
        token: registrationToken.value,
        pin,
      })
      return response
    } catch (e: any) {
      const data = e?.data
      let firstError: string | null = null

      // Top-level errors array: { errors: ["..."] }
      if (Array.isArray(data?.errors)) {
        firstError = data.errors[0]
      }
      // Field-level errors: { pin: { errors: ["..."] }, token: [], ... }
      else if (data && typeof data === 'object') {
        for (const field of Object.values(data)) {
          if (field && typeof field === 'object' && !Array.isArray(field) && Array.isArray((field as any).errors) && (field as any).errors.length) {
            firstError = (field as any).errors[0]
            break
          }
        }
      }

      error.value = firstError || data?.message || null
      throw e
    } finally {
      loading.value = false
    }
  }

  /**
   * Clear all registration state
   */
  const resetRegistration = () => {
    registrationToken.value = null
    registrationResponse.value = null
    loading.value = false
    error.value = null
  }

  return {
    // State
    registrationToken,
    registrationResponse,
    loading,
    error,

    // Actions
    register,
    sendPin,
    confirmPin,
    resetRegistration,
  }
}
