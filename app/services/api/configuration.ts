/**
 * Configuration API Service
 * Handles system configuration API calls
 */

const API_BASE = '/client-api'

export interface ConfigurationDefinition {
  [key: string]: unknown
}

export const configurationApi = {
  /**
   * Get system configuration
   * GET /client-api/configuration
   */
  getConfiguration: () =>
    $fetch<ConfigurationDefinition[]>(`${API_BASE}/configuration`, {
      credentials: 'include',
    }),
}
