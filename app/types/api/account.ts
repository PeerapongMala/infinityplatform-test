/**
 * Account API Types
 * Based on FXBO Client API schemas
 */

import type { TableConfigDefinition, TableDefinition, ResultDefinition } from './shared'

// Re-export ResultDefinition for backward compatibility
export type { ResultDefinition }

// ============================================
// Account Type Definition
// ============================================

export interface AccountTypeDefinition {
  id: number | null
  title: string | null
  category: string | null
  server: string | null
  platform: string | null
  currency: string | null
  defaultLeverage: number | null
  minDeposit: number | null
  maxLeverage: number | null
  description: string | null
  leverages?: number[]
  canChangeLeverage?: boolean
  maxAccounts?: number | null
}

// ============================================
// Account Definition
// ============================================

export interface AccountCustomField {
  name: string
  value: string | null
}

export interface AccountDefinition {
  login: string | null
  sid: number | null
  typeId: number | null
  loginSid: string | null
  currency: string | null
  leverage: number | null
  balance: number | null
  equity: number | null
  credit: number | null
  margin: number | null
  marginFree: number | null
  marginLevel: number | null
  profit: number | null
  type: AccountTypeDefinition | null
  createdAt: string | null
  updatedAt: string | null
  isArchived: boolean | null
  server: string | null
  platform: string | null
  customFields?: AccountCustomField[]
}

// ============================================
// Request Types
// ============================================

export type AccountCategory = 'live' | 'demo' | 'pamm' | 'wallet'
export type AccountScope = 'deposit' | 'withdrawal' | 'transferFrom' | 'transferTo'

export interface AccountsListRequest {
  category?: AccountCategory
  scope?: AccountScope
}

export interface CreateAccountRequest {
  typeId: number
  leverage?: number
  currency?: string
  initialBalance?: string
  ibId?: number
}

export interface CreateAccountResponse {
  login: string
  sid: number
}

export interface ChangeLeverageRequest {
  loginSid: string
  leverage: number
}

// ============================================
// Change Account Password
// ============================================

export interface ChangeAccountPasswordRequest {
  loginSid?: string | null
  password?: string | null
  pin?: string | null
  passwordType?: 'investor' | 'main'
}

// ============================================
// Trading History
// ============================================

export interface TradingHistoryRequest {
  loginSid?: string | null
  tableConfig: TableConfigDefinition
}

export type TradingHistoryResponse = TableDefinition

// ============================================
// Send Report
// ============================================

export interface ChangeSendReportRequest {
  loginSid?: string | null
  sendReport?: boolean
}

// ============================================
// Swap-Free
// ============================================

export interface SwapFreeRequestForm {
  fields?: Array<{
    name?: string
    type?: string
    label?: string
    value?: unknown
  }>
}

export interface SwapFreeRequest {
  [key: string]: unknown
}

// ============================================
// Custom Fields
// ============================================

export interface UpdateCustomFieldsRequest {
  [key: string]: unknown
}

// ============================================
// UI Mapped Types (for components)
// ============================================

export interface AccountCardData {
  accountId: string
  accountName?: string
  amount: number
  accountType: string
  accountTypeLabel: string
  balance: number
  creditBonus: number
  leverage: string
  iconUrl?: string
}

export interface UpdateAccountNameRequest {
  login: string
  sid: number
  customFields: AccountCustomField[]
}
