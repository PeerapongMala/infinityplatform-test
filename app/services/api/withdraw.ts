/**
 * Withdraw API Service
 * Handles withdrawal-related API calls
 */

import type {
  WithdrawPaymentSystem,
  PaymentDetail,
  WithdrawRequest,
  WithdrawResponse,
  WithdrawFeesRequest,
  WithdrawDetailRequest,
  WithdrawDetailResponse,
  UploadConfigDefinition,
  UploadPaymentDetailRequest,
  DeletePaymentDetailResponse,
} from '~/types/api/withdraw'
import type {
  FeeDefinition,
  PspAmountConversionRequest,
  PspAmountConversionResponse,
} from '~/types/api/shared'
import type { AuthFetchFn } from '~/utils/api'

const API_BASE = '/client-api'

export function createWithdrawApi(fetchFn: AuthFetchFn) {
  return {
    // ============================================
    // Payment Systems
    // ============================================

    /**
     * Get available withdrawal payment systems (all)
     * GET /client-api/payment-systems/withdrawal
     */
    getPaymentSystems: () =>
      fetchFn<WithdrawPaymentSystem[]>(`${API_BASE}/payment-systems/withdrawal`),

    /**
     * Get withdrawal payment systems for a specific account
     * GET /client-api/payment-systems/withdrawal/{loginSid}
     */
    getPaymentSystemsByAccount: (loginSid: string) =>
      fetchFn<WithdrawPaymentSystem[]>(`${API_BASE}/payment-systems/withdrawal/${loginSid}`),

    // ============================================
    // Payment Details (saved bank accounts / wallets)
    // ============================================

    /**
     * Get all saved payment details
     * GET /client-api/payment-details
     */
    getPaymentDetails: () =>
      fetchFn<PaymentDetail[]>(`${API_BASE}/payment-details`),

    /**
     * Get saved payment details for a specific payment system
     * GET /client-api/payment-details/{paymentSystemId}
     */
    getPaymentDetailsBySystem: (paymentSystemId: number) =>
      fetchFn<PaymentDetail[]>(`${API_BASE}/payment-details/${paymentSystemId}`),

    /**
     * Get payment detail configuration templates
     * GET /client-api/payment-details/configs
     */
    getPaymentDetailConfigs: () =>
      fetchFn<UploadConfigDefinition[]>(`${API_BASE}/payment-details/configs`),

    /**
     * Upload (create) a new payment detail
     * POST /client-api/payment-details/upload
     */
    uploadPaymentDetail: (data: UploadPaymentDetailRequest) =>
      fetchFn<PaymentDetail>(`${API_BASE}/payment-details/upload`, {
        method: 'POST',
        body: data,
      }),

    /**
     * Delete a saved payment detail
     * DELETE /client-api/payment-details/{id}
     */
    deletePaymentDetail: (id: number) =>
      fetchFn<DeletePaymentDetailResponse>(`${API_BASE}/payment-details/${id}`, {
        method: 'DELETE',
      }),

    // ============================================
    // Withdrawal Info
    // ============================================

    /**
     * Get available amount for withdrawal
     * GET /client-api/accounts/{loginSid}/available-amount-for-withdrawal
     */
    getAvailableAmount: (loginSid: string) =>
      fetchFn<{ availableAmount: number }>(`${API_BASE}/accounts/${loginSid}/available-amount-for-withdrawal`),

    /**
     * Get withdrawal detail (preview with fees, min/max)
     * POST /client-api/withdrawal/detail
     */
    getWithdrawalDetail: (data: WithdrawDetailRequest) =>
      fetchFn<WithdrawDetailResponse>(`${API_BASE}/withdrawal/detail`, {
        method: 'POST',
        body: data,
      }),

    // ============================================
    // Fees
    // ============================================

    /**
     * Get withdrawal fees
     * POST /client-api/payout/fees
     */
    getPayoutFees: (data: WithdrawFeesRequest) =>
      fetchFn<FeeDefinition[]>(`${API_BASE}/payout/fees`, {
        method: 'POST',
        body: data,
      }),

    // ============================================
    // Amount Conversion
    // ============================================

    /**
     * Convert amount using PSP rule (spec-compliant)
     * POST /client-api/convert/amount
     */
    convertAmount: (data: PspAmountConversionRequest) =>
      fetchFn<PspAmountConversionResponse>(`${API_BASE}/convert/amount`, {
        method: 'POST',
        body: data,
      }),

    // ============================================
    // Withdraw Actions
    // ============================================

    /**
     * Submit withdrawal request
     * POST /client-api/payout
     * Response may contain multi-step data
     */
    submitWithdraw: (data: WithdrawRequest) =>
      fetchFn<WithdrawResponse>(`${API_BASE}/payout`, {
        method: 'POST',
        body: data,
      }),
  }
}
