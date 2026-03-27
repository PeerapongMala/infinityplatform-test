/**
 * Payment Details API Types
 * Based on FXBO Client API spec
 */

// ============================================
// Payment Detail Definition
// GET /client-api/payment-details
// ============================================

export interface PaymentDetailDefinition {
  id?: number | null
  uploadConfig?: {
    id?: number | null
    title?: string | null
    category?: string | null
    type?: string | null
    description?: string | null
    [key: string]: unknown
  } | null
  status?: string | null
  declineReason?: string | null
  description?: string | null
  number?: string | null
  createdAt?: string | null
  data?: string[] | null
}

// ============================================
// Payment Details Config
// GET /client-api/payment-details/configs
// ============================================

export interface PaymentDetailConfigField {
  name?: string | null
  type?: string | null
  label?: string | null
  required?: boolean
  options?: Array<{ label: string; value: string }>
}

export interface PaymentDetailConfig {
  id?: number | null
  paymentSystemId?: number | null
  paymentSystemName?: string | null
  fields?: PaymentDetailConfigField[]
}

// ============================================
// Upload Payment Detail
// POST /client-api/payment-details/upload
// ============================================

export interface PaymentDetailUploadRequest {
  paymentSystemId?: number | null
  fields?: Record<string, string>
  [key: string]: unknown
}
