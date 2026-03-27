/**
 * Transaction API Types
 * Based on FXBO Client API Swagger spec
 */

import type {
  TableConfigDefinition,
  TableDefinition,
} from './shared'

// Re-export for consumers
export type { TableDefinition, TableConfigDefinition }

// ============================================
// Transaction Definition (from cancel response)
// ============================================

export interface TransactionDefinition {
  id?: number | null
  status?: string | null
  type?: string | null
  amount?: number | null
  currency?: string | null
  createdAt?: string | null
  processedAt?: string | null
  paymentSystem?: Record<string, unknown> | null
  reason?: string | null
  canCancel?: boolean
}

// ============================================
// Transaction List (uses TableConfig like transfers)
// POST /client-api/transactions
// ============================================

export interface TransactionListRequest {
  tableConfig: TableConfigDefinition
}

export type TransactionListResponse = TableDefinition
