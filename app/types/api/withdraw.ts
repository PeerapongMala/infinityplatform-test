/**
 * Withdraw API Types
 * Based on FXBO Client API Swagger spec
 */

import type {
  PaymentSystemDefinition,
  FeeDefinition,
  FeesRequest,
  PaymentFormRequest,
  PaymentStep2DataDefinition,
  PaymentStep3DataDefinition,
  FormDefinition,
  ResultDefinition,
} from './shared'

// Re-export shared types used by withdraw consumers
export type {
  PaymentSystemDefinition,
  FeeDefinition,
  PaymentStep2DataDefinition,
  PaymentStep3DataDefinition,
}

// ============================================
// Payment System (Withdrawal, matches FXBO spec)
// GET /client-api/payment-systems/withdrawal
// ============================================

export type WithdrawPaymentSystem = PaymentSystemDefinition

// ============================================
// Payment Detail (Bank account / Wallet)
// GET /client-api/payment-details
// ============================================

export interface PaymentDetail {
  id?: number | null
  uploadConfig?: Record<string, unknown> | null
  status?: string | null
  declineReason?: string | null
  description?: string | null
  number?: string | null
  createdAt?: string | null
  data?: string[] | null
}

// ============================================
// Payment Detail Configuration
// GET /client-api/payment-details/configs
// ============================================

export interface UploadConfigDefinition {
  id?: number | null
  title?: string | null
  category?: string | null
  type?: string | null
  description?: string | null
  requiredForVerification?: boolean
  canResubmit?: boolean
  config?: string[] | null
}

// ============================================
// Upload Payment Detail
// POST /client-api/payment-details/upload
// ============================================

export interface UploadPaymentDetailDataItem {
  key: string
  value: unknown
}

export interface UploadPaymentDetailRequest {
  data: UploadPaymentDetailDataItem[]
  configId: number
}

// ============================================
// Withdrawal Fees
// POST /client-api/payout/fees
// ============================================

export type WithdrawFeesRequest = FeesRequest

export type WithdrawFeesResponse = FeeDefinition[]

// ============================================
// Withdraw Request / Response (Multi-step flow)
// POST /client-api/payout
// ============================================

/**
 * Payout request — FXBO uses form-based submission
 * Same pattern as deposit
 */
export type WithdrawRequest = PaymentFormRequest

/** Full withdrawal response matching FXBO spec */
export interface WithdrawResponse {
  transactionId?: string | null
  form?: FormDefinition | null
  step2AdditionalData?: PaymentStep2DataDefinition | null
  step3AdditionalData?: PaymentStep3DataDefinition | null
  localDepositorRequestId?: string | null
  pspStrategy?: string | null
}

// ============================================
// Withdrawal Detail (Preview)
// POST /client-api/withdrawal/detail
// ============================================

export interface WithdrawDetailRequest {
  localDepositorId?: number | null
  paymentSystemId?: number | null
  paymentDetailsId?: number | null
  loginSid?: string | null
  amount?: number | null
  currency?: string | null
}

export interface WithdrawDetailResponse {
  pspId?: number | null
  pspRuleId?: number | null
  loginSid?: string | null
  amount?: number | null
  currency?: string | null
  vendorCurrency?: string | null
  divider?: number | null
  rate?: number | null
  fees?: FeeDefinition[] | null
  minAmount?: number | null
  maxAmount?: number | null
  description?: string | null
  ruleDescription?: string | null
}

// ============================================
// Delete Payment Detail
// DELETE /client-api/payment-details/{id}
// ============================================

export type DeletePaymentDetailResponse = ResultDefinition
