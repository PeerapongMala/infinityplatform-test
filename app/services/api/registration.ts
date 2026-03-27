/**
 * Registration API Service
 * Handles registration API calls
 */

import type {
  RegistrationRequest,
  RegistrationResponse,
  SendPinByTokenRequest,
  ConfirmByTokenRequest,
  RegistrationResultDefinition,
} from '~/types/api/registration'
import { API_BASE } from '~/constants/api'

export const registrationApi = {
  /**
   * Register a new user
   */
  register: (data: RegistrationRequest) =>
    $fetch<RegistrationResponse>(`${API_BASE}/registration`, {
      method: 'PUT',
      body: data,
    }),

  sendPinByToken: (data: SendPinByTokenRequest) =>
    $fetch<RegistrationResultDefinition>(`${API_BASE}/registration/send-pin-by-token`, {
      method: 'POST',
      body: data,
    }),

  confirmByToken: (data: ConfirmByTokenRequest) =>
    $fetch<RegistrationResultDefinition>(`${API_BASE}/registration/confirmation-by-token`, {
      method: 'POST',
      body: data,
    }),
}
