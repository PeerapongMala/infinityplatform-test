/**
 * Transaction API Service
 * Handles transaction history API calls
 */

import type {
  TransactionListRequest,
  TransactionListResponse,
  TransactionDefinition,
} from '~/types/api/transaction'
import type { AuthFetchFn } from '~/utils/api'

const API_BASE = '/client-api'

export function createTransactionApi(fetchFn: AuthFetchFn) {
  return {
    /**
     * Get transaction list (tableConfig format)
     * POST /client-api/transactions
     */
    getTransactions: (data: TransactionListRequest) =>
      fetchFn<TransactionListResponse>(`${API_BASE}/transactions`, {
        method: 'POST',
        body: data,
      }),

    /**
     * Cancel a pending transaction
     * PATCH /client-api/transactions/cancel/{id}
     * Returns "Access denied" if transaction cannot be canceled
     */
    cancelTransaction: (id: number | string) =>
      fetchFn<TransactionDefinition>(`${API_BASE}/transactions/cancel/${id}`, {
        method: 'PATCH',
      }),
  }
}
