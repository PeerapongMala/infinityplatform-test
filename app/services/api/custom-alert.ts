/**
 * Custom Alert API Service
 * GET /client-api/custom-alerts
 */

import { API_BASE } from '~/constants/api'
import type { CustomAlertDefinition } from '~/types/api/custom-alert'
import type { AuthFetchFn } from '~/utils/api'

export function createCustomAlertApi(fetchFn: AuthFetchFn) {
  return {
    /**
     * Get available custom alerts
     * GET /client-api/custom-alerts
     */
    getAlerts: () =>
      fetchFn<CustomAlertDefinition[]>(`${API_BASE}/custom-alerts`),
  }
}
