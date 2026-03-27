/**
 * Account API Service
 * Handles all account-related API calls
 */

import type {
  AccountDefinition,
  AccountTypeDefinition,
  AccountCategory,
  CreateAccountRequest,
  CreateAccountResponse,
  ChangeLeverageRequest,
  ChangeAccountPasswordRequest,
  TradingHistoryRequest,
  ChangeSendReportRequest,
  SwapFreeRequestForm,
  SwapFreeRequest,
  UpdateCustomFieldsRequest,
} from '~/types/api/account'
import type { ResultDefinition, TableDefinition } from '~/types/api/shared'
import { API_BASE } from '~/constants/api'

// Common fetch options for authenticated requests
const authFetchOptions = {
  credentials: 'include' as const,
}

export const accountApi = {
  // ============================================
  // Account Data
  // ============================================

  /**
   * Get accounts list
   * POST /client-api/accounts
   */
  getAccounts: (category?: AccountCategory) =>
    $fetch<AccountDefinition[]>(`${API_BASE}/accounts`, {
      ...authFetchOptions,
      method: 'POST',
      body: category ? { category } : {},
    }),

  /**
   * Get account types
   * GET /client-api/accounts/types
   */
  getAccountTypes: () =>
    $fetch<AccountTypeDefinition[]>(`${API_BASE}/accounts/types`, authFetchOptions),

  /**
   * Get single account by loginSid
   * GET /client-api/accounts/{loginSid}
   */
  getAccount: (loginSid: string) =>
    $fetch<AccountDefinition>(`${API_BASE}/accounts/${loginSid}`, authFetchOptions),

  /**
   * Create a new account
   * POST /client-api/accounts/new
   */
  createAccount: (data: CreateAccountRequest) =>
    $fetch<CreateAccountResponse>(`${API_BASE}/accounts/new`, {
      ...authFetchOptions,
      method: 'POST',
      body: data,
    }),

  // ============================================
  // Account Changes
  // ============================================

  /**
   * Change account leverage
   * POST /client-api/accounts/change/leverage
   */
  changeLeverage: (data: ChangeLeverageRequest) =>
    $fetch<ResultDefinition>(`${API_BASE}/accounts/change/leverage`, {
      ...authFetchOptions,
      method: 'POST',
      body: data,
    }),

  /**
   * Change account password (trading password)
   * POST /client-api/accounts/change/password
   */
  changePassword: (data: ChangeAccountPasswordRequest) =>
    $fetch<ResultDefinition>(`${API_BASE}/accounts/change/password`, {
      ...authFetchOptions,
      method: 'POST',
      body: data,
    }),

  /**
   * Change send report preference
   * PUT /client-api/accounts/change/send-report
   */
  changeSendReport: (data: ChangeSendReportRequest) =>
    $fetch<ResultDefinition>(`${API_BASE}/accounts/change/send-report`, {
      ...authFetchOptions,
      method: 'PUT',
      body: data,
    }),

  // ============================================
  // Trading History
  // ============================================

  /**
   * Get trading history for an account
   * POST /client-api/accounts/trading-history
   */
  getTradingHistory: (data: TradingHistoryRequest) =>
    $fetch<TableDefinition>(`${API_BASE}/accounts/trading-history`, {
      ...authFetchOptions,
      method: 'POST',
      body: data,
    }),

  // ============================================
  // Swap-Free
  // ============================================

  /**
   * Get swap-free request form
   * GET /client-api/accounts/{loginSid}/swap-free-request-form/
   */
  getSwapFreeForm: (loginSid: string) =>
    $fetch<SwapFreeRequestForm>(`${API_BASE}/accounts/${loginSid}/swap-free-request-form/`, authFetchOptions),

  /**
   * Submit swap-free request
   * POST /client-api/accounts/{loginSid}/swap-free-request/
   */
  submitSwapFreeRequest: (loginSid: string, data: SwapFreeRequest) =>
    $fetch<ResultDefinition>(`${API_BASE}/accounts/${loginSid}/swap-free-request/`, {
      ...authFetchOptions,
      method: 'POST',
      body: data,
    }),

  // ============================================
  // Custom Fields
  // ============================================

  /**
   * Update account custom fields
   * POST /client-api/accounts/update-custom-fields
   */
  updateCustomFields: (data: UpdateCustomFieldsRequest) =>
    $fetch(`${API_BASE}/accounts/update-custom-fields`, {
      ...authFetchOptions,
      method: 'POST',
      body: data,
    }),
}
