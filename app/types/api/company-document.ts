/**
 * Company Document API Types
 * Types for company documents (terms, policies) that users must accept
 */

// API response type for a single company document
export interface CompanyDocumentDefinition {
  id: number | null
  createdAt: string | null
  type: string | null
  name: string | null
  showInRegistration: boolean | null
  tag: string | null
  acceptIn: string | null
  acceptText: string | null
  version: number | null
  path: string | null
}

// Request: fetch documents filtered by context
export interface GetCompanyDocumentsListRequest {
  acceptIn?: 'any_page' | 'registration' | 'login' | 'deposit' | 'new_account_confirmation'
}

// Request: accept documents by ID list
export interface AcceptCompanyDocumentsRequest {
  acceptedIdList: number[]
}

// Response: accept result
export interface ResultDefinition {
  result: boolean
  message: string | null
  data: unknown
}
