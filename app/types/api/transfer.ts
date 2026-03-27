/**
 * Transfer API Types
 * Based on FXBO Client API Swagger spec
 */

import type {
  TableConfigDefinition,
  TableDefinition,
  ResultDefinition,
} from './shared'

// Re-export for consumers
export type { TableDefinition }

// ============================================
// Transfer Request / Response
// POST /client-api/transfers/new
// ============================================

export interface TransferRequest {
  fromLoginSid: string
  toLoginSid: string
  amount: number
}

export interface TransferDefinition {
  id?: number | null
  status?: string | null
  type?: string | null
  amount?: number | null
  createdAt?: string | null
  fromAccount?: unknown | null
  toAccount?: unknown | null
}

export type TransferResponse = TransferDefinition

// ============================================
// Transfer to Any (external)
// POST /client-api/transfers/any/new
// ============================================

export interface TransferAnyRequest {
  fromLoginSid?: string | null
  recipientId?: number | null
  toAccountLogin?: string | null
  amount?: string | null
  currency?: string | null
  pinCode?: string | null
  totp?: string | null
}

// ============================================
// Transfer Check (Preview)
// POST /client-api/transfers/check
// ============================================

export interface TransferCheckRequest {
  fromLoginSid?: string | null
  toLoginSid?: string | null
  amount?: string | null
  currency?: string | null
}

export interface TransferCheckResponse {
  fromAccount?: string | null
  toAccount?: string | null
  amount?: number | null
  currency?: string | null
  rate?: string | null
  calculatedAmount?: string | null
  calculatedCurrency?: string | null
}

// ============================================
// Convert Rate
// POST /client-api/transfers/convert/rate
// ============================================

export interface TransferConvertRateRequest {
  fromCurrency: string
  toCurrency: string
  amount: string
  direction?: 'direct' | 'reverse'
}

export interface TransferConvertRateResponse {
  rate: string
}

// ============================================
// Transfer List
// POST /client-api/transfers/
// ============================================

export interface TransfersListRequest {
  tableConfig: TableConfigDefinition
}

export type TransfersListResponse = TableDefinition

// ============================================
// Decline Transfer
// PATCH /client-api/transfers/{id}/decline
// ============================================

export interface DeclineTransferDefinition {
  id?: number | null
  status?: string | null
  amount?: string | null
  createdAt?: string | null
  type?: string | null
  currency?: string | null
  fromAccount?: string | null
  toAccount?: string | null
}

export interface DeclineTransferResponse {
  transfer: DeclineTransferDefinition
}
