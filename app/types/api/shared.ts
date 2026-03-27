/**
 * Shared API Types
 * Common types used across multiple API services, matching FXBO Client API spec
 */

// ============================================
// Generic Result
// ============================================

export interface ResultDefinition {
  result: boolean
  message?: string | null
  data?: unknown
}

// ============================================
// Fee Definition (used by deposit/fees and payout/fees)
// ============================================

export interface FeeDefinition {
  name?: string | null
  fee?: string | null
  feeType?: string | null
  minFee?: string | null
  minFeeType?: string | null
  maxFee?: string | null
  maxFeeType?: string | null
  description?: string | null
  isVisible?: boolean
  visible?: boolean
}

// ============================================
// Fee Request (shared by deposit/fees and payout/fees)
// ============================================

export interface FeesRequest {
  paymentSystemId?: number | null
  loginSid?: string | null
  currency?: string | null
  requestedAmount?: string | null
}

// ============================================
// Payment System (from FXBO spec)
// Used by both deposit and withdrawal payment systems
// ============================================

export interface PaymentSystemDefinition {
  id?: number | null
  logo?: string | null
  displayName?: string | null
  displayOrder?: number | null
  paymentDetailsPolicy?: string | null
  description?: string | null
  currencies?: string[] | null
  paymentDetailsConfigId?: number | null
}

// ============================================
// Multi-step Payment Types
// ============================================

export interface PaymentStep2DataDefinition {
  minAmount?: string
  maxAmount?: string
  rate?: string
  currency?: string
  fees?: FeeDefinition[]
  description?: string | null
  ruleDescription?: string | null
  calculatedAmountCurrency?: string | null
  pspRule?: number | null
}

export interface PaymentStep3ConfirmItem {
  label: string
  value: string
}

export interface PaymentStep3DataDefinition {
  confirmData?: PaymentStep3ConfirmItem[]
}

export interface FormFieldDefinition {
  name?: string
  type?: string
  label?: string
  value?: unknown
  required?: boolean
  errors?: string[]
  children?: FormFieldDefinition[]
  options?: Record<string, unknown>
}

export interface FormDefinition {
  fields?: FormFieldDefinition[]
  errors?: string[]
}

// ============================================
// Form-based Payment Request (used by deposit & payout)
// ============================================

export interface PaymentFormRequest {
  form?: string[] | null
  [key: string]: unknown
}

// ============================================
// PSP Amount Conversion (used by deposit & withdraw step 2)
// ============================================

export interface PspAmountConversionRequest {
  pspRule?: number
  loginSid?: string
  amount?: string
  direction?: 'direct' | 'reverse'
}

export interface PspAmountConversionResponse {
  calculatedAmount: string
  direction: string
}

// ============================================
// Table Configuration (used by transactions, transfers list, trading history)
// Matches FXBO spec exactly
// ============================================

export interface TableFilterDefinition {
  field: string
  modificator?: string
  value?: string[]
}

export interface TableConfigDefinition {
  filters?: TableFilterDefinition[]
  segment?: Record<string, unknown>
  sorting?: Record<string, unknown>
  csv?: boolean
  withTotals?: boolean
}

export interface TableColumnDefinition {
  key?: string
  title?: string
  filter?: unknown
}

export interface TableRowDataItem {
  key?: string
  value?: string
}

export interface TableRowDefinition {
  data?: TableRowDataItem[]
}

export interface TotalDefinition {
  field?: string
  total?: number
}

export interface TableDefinition {
  columns?: TableColumnDefinition[]
  rows?: TableRowDefinition[]
  totals?: TotalDefinition[]
  canExportToCsv?: boolean
  canFilter?: boolean
}
