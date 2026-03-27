/**
 * Dict API Service
 * Handles dictionary/reference data API calls
 */

import type { LanguageDefinition } from '~/types/api/dict'
import { API_BASE } from '~/constants/api'

export const dictApi = {
  /**
   * Get available languages
   */
  getLanguages: () =>
    $fetch<LanguageDefinition[]>(`${API_BASE}/dict/languages`),
}
