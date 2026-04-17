/**
 * Custom Alert types — matches FXBO CustomAlertDefinition schema
 * GET /client-api/custom-alerts
 */

export interface CustomAlertDefinition {
  id: number
  content: string
  visibleFrom?: string | null
  visibleTo?: string | null
  structuredContent?: {
    text?: string | null
  } | null
  structuredContentText?: string | null
}
