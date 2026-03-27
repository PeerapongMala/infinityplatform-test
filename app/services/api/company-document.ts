/**
 * Company Document API Service
 * Handles fetching and accepting company documents (terms, policies)
 */

import type {
  CompanyDocumentDefinition,
  AcceptCompanyDocumentsRequest,
  ResultDefinition,
} from '~/types/api/company-document'
import { API_BASE } from '~/constants/api'

const authFetchOptions = {
  credentials: 'include' as const,
}

export const companyDocumentApi = {
  /** Fetch documents that need to be accepted */
  getForAccept: () =>
    $fetch<CompanyDocumentDefinition[]>(`${API_BASE}/company-documents/for-accept`, {
      ...authFetchOptions,
    }),

  /** Fetch list of already accepted documents */
  getAccepted: () =>
    $fetch<CompanyDocumentDefinition[]>(`${API_BASE}/company-documents/accepted`, {
      ...authFetchOptions,
    }),

  /** Accept documents by sending their IDs */
  accept: (data: AcceptCompanyDocumentsRequest) =>
    $fetch<ResultDefinition>(`${API_BASE}/company-documents/accept`, {
      ...authFetchOptions,
      method: 'PUT',
      body: data,
    }),
}
