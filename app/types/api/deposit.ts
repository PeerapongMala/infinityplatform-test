/**
 * Deposit API Types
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
  PspAmountConversionRequest,
  PspAmountConversionResponse,
  ResultDefinition,
} from './shared'

// Re-export shared types used by deposit consumers
export type {
  PaymentSystemDefinition,
  FeeDefinition,
  PaymentStep2DataDefinition,
  PaymentStep3DataDefinition,
  PspAmountConversionRequest,
  PspAmountConversionResponse,
}

// ============================================
// Payment System (matches FXBO spec)
// GET /client-api/payment-systems/deposit
// ============================================

export type PaymentSystem = PaymentSystemDefinition

// ============================================
// Deposit Fees
// POST /client-api/deposit/fees
// ============================================

export type DepositFeesRequest = FeesRequest

export type DepositFeesResponse = FeeDefinition[]

// ============================================
// Amount Conversion
// POST /client-api/convert/amount
// ============================================

// Legacy types kept for backward compatibility in pages
/** @deprecated Use PspAmountConversionRequest for spec-compliant calls */
export interface ConvertAmountRequest {
  amount: number
  fromCurrency: string
  toCurrency: string
  paymentSystemId?: number
  loginSid?: string
}

/** @deprecated Use PspAmountConversionResponse for spec-compliant calls */
export interface ConvertAmountResponse {
  amount: number
  convertedAmount: number
  rate: number
  fee: number
  creditedAmount: number
}

// ============================================
// Deposit Request / Response (Multi-step flow)
// POST /client-api/deposit
// ============================================

/**
 * Deposit request — FXBO uses form-based submission
 * The form values are returned by step2AdditionalData from payment system config
 */
export type DepositRequest = PaymentFormRequest

export interface DepositExecuteDefinition {
  transactionId?: string | null
  redirectUrl?: string | null
  status?: string | null
}

/** Full deposit response matching FXBO spec */
export interface DepositResponse {
  depositResult?: DepositExecuteDefinition | null
  form?: FormDefinition | null
  step2AdditionalData?: PaymentStep2DataDefinition | null
  step3AdditionalData?: PaymentStep3DataDefinition | null
}

// ============================================
// Demo Deposit
// POST /client-api/deposit/demo
// ============================================

export interface DepositDemoRequest {
  loginSid?: string | null
  amount?: number | null
}

export type DepositDemoResponse = ResultDefinition
