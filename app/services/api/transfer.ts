/**
 * Transfer API Service
 * Handles fund transfer between accounts
 */

import type {
  TransferRequest,
  TransferResponse,
  TransferCheckRequest,
  TransferCheckResponse,
  TransferConvertRateRequest,
  TransferConvertRateResponse,
  TransfersListRequest,
  TransfersListResponse,
  TransferAnyRequest,
  TransferDefinition,
  DeclineTransferResponse,
} from '~/types/api/transfer'
import type { AuthFetchFn } from '~/utils/api'

const API_BASE = '/client-api'

export function createTransferApi(fetchFn: AuthFetchFn) {
  return {
    // ============================================
    // Transfer Actions
    // ============================================

    /**
     * Submit a new transfer between own accounts
     * POST /client-api/transfers/new
     */
    submitTransfer: (data: TransferRequest) =>
      fetchFn<TransferResponse>(`${API_BASE}/transfers/new`, {
        method: 'POST',
        body: data,
      }),

    /**
     * Transfer to any recipient (external account)
     * POST /client-api/transfers/any/new
     */
    transferToAny: (data: TransferAnyRequest) =>
      fetchFn<TransferDefinition>(`${API_BASE}/transfers/any/new`, {
        method: 'POST',
        body: data,
      }),

    // ============================================
    // Preview / Check
    // ============================================

    /**
     * Preview / check transfer before submitting
     * POST /client-api/transfers/check
     * Returns approximate transfer result (rate, calculated amount)
     */
    checkTransfer: (data: TransferCheckRequest) =>
      fetchFn<TransferCheckResponse>(`${API_BASE}/transfers/check`, {
        method: 'POST',
        body: data,
      }),

    /**
     * Get conversion rate between currencies
     * POST /client-api/transfers/convert/rate
     */
    getConvertRate: (data: TransferConvertRateRequest) =>
      fetchFn<TransferConvertRateResponse>(`${API_BASE}/transfers/convert/rate`, {
        method: 'POST',
        body: data,
      }),

    // ============================================
    // Transfer List
    // ============================================

    /**
     * Get list of transfers (with pagination, sorting, filtering)
     * POST /client-api/transfers/
     */
    getTransfers: (data: TransfersListRequest) =>
      fetchFn<TransfersListResponse>(`${API_BASE}/transfers/`, {
        method: 'POST',
        body: data,
      }),

    // ============================================
    // Transfer Management
    // ============================================

    /**
     * Decline a pending transfer
     * PATCH /client-api/transfers/{id}/decline
     */
    declineTransfer: (id: number | string) =>
      fetchFn<DeclineTransferResponse>(`${API_BASE}/transfers/${id}/decline`, {
        method: 'PATCH',
      }),
  }
}
