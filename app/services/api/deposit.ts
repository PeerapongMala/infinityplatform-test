/**
 * Deposit API Service
 * Handles deposit-related API calls
 */

import type {
  PaymentSystem,
  DepositFeesRequest,
  DepositRequest,
  DepositResponse,
  DepositDemoRequest,
  DepositDemoResponse,
} from '~/types/api/deposit'
import type {
  PspAmountConversionRequest,
  PspAmountConversionResponse,
  FeeDefinition,
} from '~/types/api/shared'
import type { AuthFetchFn } from '~/utils/api'

const API_BASE = '/client-api'

export function createDepositApi(fetchFn: AuthFetchFn) {
  return {
    // ============================================
    // Payment Systems
    // ============================================

    /**
     * Get available deposit payment systems (all)
     * GET /client-api/payment-systems/deposit
     */
    getPaymentSystems: () =>
      fetchFn<PaymentSystem[]>(`${API_BASE}/payment-systems/deposit`),

    /**
     * Get deposit payment systems for a specific account
     * GET /client-api/payment-systems/deposit/{loginSid}
     */
    getPaymentSystemsByAccount: (loginSid: string) =>
      fetchFn<PaymentSystem[]>(`${API_BASE}/payment-systems/deposit/${loginSid}`),

    // ============================================
    // Fees
    // ============================================

    /**
     * Get deposit fees for a specific payment method/amount
     * POST /client-api/deposit/fees
     * Returns array of FeeDefinition
     */
    getDepositFees: (data: DepositFeesRequest) =>
      fetchFn<FeeDefinition[]>(`${API_BASE}/deposit/fees`, {
        method: 'POST',
        body: data,
      }),

    // ============================================
    // Amount Conversion
    // ============================================

    /**
     * Convert amount using PSP rule (spec-compliant)
     * POST /client-api/convert/amount
     * Uses pspRule + direction (from step2AdditionalData)
     */
    convertAmount: (data: PspAmountConversionRequest) =>
      fetchFn<PspAmountConversionResponse>(`${API_BASE}/convert/amount`, {
        method: 'POST',
        body: data,
      }),

    // ============================================
    // Deposit Actions
    // ============================================

    /**
     * Submit deposit request
     * POST /client-api/deposit
     * Response may contain multi-step data (step2AdditionalData, step3AdditionalData)
     */
    submitDeposit: (data: DepositRequest) =>
      fetchFn<DepositResponse>(`${API_BASE}/deposit`, {
        method: 'POST',
        body: data,
      }),

    /**
     * Add funds to demo account (instant credit)
     * POST /client-api/deposit/demo
     */
    depositDemo: (data: DepositDemoRequest) =>
      fetchFn<DepositDemoResponse>(`${API_BASE}/deposit/demo`, {
        method: 'POST',
        body: data,
      }),
  }
}
