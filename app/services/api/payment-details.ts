/**
 * Payment Details API Service
 * Handles payment details CRUD operations
 */

import type {
  PaymentDetailDefinition,
  PaymentDetailConfig,
  PaymentDetailUploadRequest,
} from '~/types/api/payment-details'
import type { ResultDefinition } from '~/types/api/shared'
import type { AuthFetchFn } from '~/utils/api'

const API_BASE = '/client-api'

export function createPaymentDetailsApi(fetchFn: AuthFetchFn) {
  return {
    /**
     * Get all payment details
     * GET /client-api/payment-details
     */
    getAll: () =>
      fetchFn<PaymentDetailDefinition[]>(`${API_BASE}/payment-details`),

    /**
     * Get payment details by payment system ID
     * GET /client-api/payment-details/{paymentSystemId}
     */
    getByPaymentSystem: (paymentSystemId: number) =>
      fetchFn<PaymentDetailDefinition[]>(`${API_BASE}/payment-details/${paymentSystemId}`),

    /**
     * Get payment details configs (form fields for upload)
     * GET /client-api/payment-details/configs
     */
    getConfigs: () =>
      fetchFn<PaymentDetailConfig[]>(`${API_BASE}/payment-details/configs`),

    /**
     * Upload new payment detail
     * POST /client-api/payment-details/upload
     */
    upload: (data: PaymentDetailUploadRequest) =>
      fetchFn<ResultDefinition>(`${API_BASE}/payment-details/upload`, {
        method: 'POST',
        body: data,
      }),

    /**
     * Delete a payment detail
     * DELETE /client-api/payment-details/{id}
     */
    delete: (id: number) =>
      fetchFn<ResultDefinition>(`${API_BASE}/payment-details/${id}`, {
        method: 'DELETE',
      }),
  }
}
