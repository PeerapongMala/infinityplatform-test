// ============================================
// Questionnaire / Applications Config Types
// ============================================

export interface QuestionnaireField {
  label: string
  key: string
  dataType: string
  fieldType: 'info' | 'choice' | 'country' | 'text' | 'number' | 'file'
  description: string
  required: boolean
  choices: (string | number)[]
  choiceLabels: string[]
  example: string | string[] | null
  validators: string[]
  multiple: boolean
  placeholder: string | null
  help: string | null
  options: Record<string, string> | string[]
  hidden: boolean
}

export interface QuestionnaireStep {
  title: string
  fields: Record<string, QuestionnaireField>
}

export type QuestionnaireConfig = Record<string, QuestionnaireStep>

export interface ApplicationConfigResponse {
  config: QuestionnaireConfig
}
