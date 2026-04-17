<script setup lang="ts">
import { ChevronRight, CheckCircle2, XCircle, Clock } from 'lucide-vue-next'
import type { QuestionnaireStep, QuestionnaireField } from '~/types/api/questionnaire'
import { countries } from '~/data/countries'
import { API_BASE } from '~/constants/api'

definePageMeta({ middleware: 'auth' })

const { t } = useI18n()
const { authFetch } = useAuthFetch()

// ============================================
// State
// ============================================
const loading = ref(true)
const submitting = ref(false)
const error = ref<string | null>(null)
const successMessage = ref<string | null>(null)

// Existing application state
const existingApplication = ref<any>(null)
const canResubmit = ref(false)
const showForm = ref(false)

// Steps parsed from config
const steps = ref<{ key: string; title: string; fields: QuestionnaireField[] }[]>([])
const currentStepIndex = ref(0)

// Form answers keyed by field key
const answers = reactive<Record<string, string>>({})

// ============================================
// Computed
// ============================================
const currentStep = computed(() => steps.value[currentStepIndex.value])
const isLastStep = computed(() => currentStepIndex.value === steps.value.length - 1)
const isFirstStep = computed(() => currentStepIndex.value === 0)
const totalSteps = computed(() => steps.value.length)

const visibleFields = computed(() =>
  currentStep.value?.fields.filter(f => !f.hidden && f.fieldType !== 'info') ?? []
)

const infoField = computed(() =>
  currentStep.value?.fields.find(f => f.fieldType === 'info')
)

const isStepValid = computed(() => {
  return visibleFields.value
    .filter(f => f.required)
    .every(f => answers[f.key] && answers[f.key]?.trim() !== '')
})

// ============================================
// Fetch config
// ============================================
async function fetchConfig() {
  loading.value = true
  error.value = null
  try {
    const response = await authFetch<any>(
      `${API_BASE}/applications/configs`,
    )

    // Support multiple response formats:
    // 1. { config: { "applications.questionnaire.step1": { ... } } }
    // 2. { "applications.questionnaire.step1": { ... } }
    // 3. [{ id, config: { ... } }]
    let config: Record<string, QuestionnaireStep> = {}

    if (response?.config && typeof response.config === 'object') {
      config = response.config
    } else if (Array.isArray(response)) {
      // Array of application configs — merge all configs that have questionnaire keys
      for (const item of response) {
        const c = item?.config || item
        if (c && typeof c === 'object') {
          Object.assign(config, c)
        }
      }
    } else if (response && typeof response === 'object') {
      config = response
    }

    const parsed: typeof steps.value = []

    // Find questionnaire step keys
    const stepKeys = Object.keys(config)
      .filter(k => k.includes('questionnaire'))
      .sort()

    for (const key of stepKeys) {
      const step = (config as any)[key]
      const fieldList = Object.values(step.fields)
      parsed.push({
        key,
        title: step.title,
        fields: fieldList as any[],
      })
    }

    steps.value = parsed

    // Initialize answers
    for (const step of parsed) {
      for (const field of step.fields) {
        if (!answers[field.key]) {
          answers[field.key] = ''
        }
      }
    }
  }
  catch (e: any) {
    error.value = e?.data?.message || e?.message || t('questionnaire.errorLoad')
  }
  finally {
    loading.value = false
  }
}

// ============================================
// Submit
// ============================================
async function handleSubmit() {
  if (!isStepValid.value) return

  // If not last step, go next
  if (!isLastStep.value) {
    currentStepIndex.value++
    return
  }

  // Submit all answers
  submitting.value = true
  error.value = null
  try {
    await authFetch(`${API_BASE}/applications/upload`, {
      method: 'POST',
      body: answers,
    })
    successMessage.value = t('questionnaire.successMessage')
  }
  catch (e: any) {
    error.value = e?.data?.message || e?.message || t('questionnaire.errorSubmit')
  }
  finally {
    submitting.value = false
  }
}

function handleBack() {
  if (!isFirstStep.value) {
    currentStepIndex.value--
  }
}

// Strip HTML tags from labels
function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '')
}

// Check if user already submitted questionnaire
async function checkExistingApplication() {
  try {
    const apps = await authFetch<any[]>(`${API_BASE}/applications`)
    const questionnaire = apps.find(a => a.type === 'questionnaire')
    if (questionnaire) {
      existingApplication.value = questionnaire
      canResubmit.value = questionnaire.uploadConfig?.canResubmit === true
      return true
    }
  } catch {}
  return false
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

function startResubmit() {
  showForm.value = true
  fetchConfig()
}

// Parse submitted answers into sections for display
const submittedSections = computed(() => {
  const data = existingApplication.value?.data?.data
  if (!data || typeof data !== 'object') return []

  const sections: { title: string; rows: { label: string; value: string }[] }[] = []

  for (const [sectionTitle, fields] of Object.entries(data)) {
    if (sectionTitle === 'Scoring') continue // skip scoring internal data
    const rows: { label: string; value: string }[] = []
    for (const [, field] of Object.entries(fields as Record<string, any>)) {
      if (!field?.label) continue
      const label = stripHtml(field.label)
      let value = field.value
      if (Array.isArray(value)) value = value.join(', ')
      if (value === true || value === 'Yes') value = 'Yes'
      if (value === false || value === 'No') value = 'No'
      rows.push({ label, value: String(value) })
    }
    if (rows.length > 0) {
      sections.push({ title: sectionTitle, rows })
    }
  }
  return sections
})

onMounted(async () => {
  const hasExisting = await checkExistingApplication()
  if (hasExisting && !showForm.value) {
    loading.value = false
    return
  }
  fetchConfig()
})
</script>

<template>
  <div class="min-h-[calc(100vh-64px)] w-full overflow-hidden bg-gradient-to-b from-[#161616] to-[#05191d]">
    <!-- Breadcrumb -->
    <nav class="flex items-center gap-0.5 px-3 md:px-6 pt-6">
      <NuxtLink to="/" class="text-xs text-[#707A8F] hover:text-white/70 transition-colors">{{ t('profile.breadcrumb.home') }}</NuxtLink>
      <ChevronRight class="size-4 shrink-0 text-[#707A8F]" :stroke-width="1.5" />
      <NuxtLink to="/profile" class="text-xs text-[#707A8F] hover:text-white/70 transition-colors">{{ t('profile.breadcrumb.profile') }}</NuxtLink>
      <ChevronRight class="size-4 shrink-0 text-[#707A8F]" :stroke-width="1.5" />
      <span class="text-xs font-semibold text-[#606E80]">{{ t('questionnaire.breadcrumb') }}</span>
    </nav>

    <div class="px-3 md:px-6 mt-6 mb-10">
      <!-- Loading -->
      <div v-if="loading" class="flex items-center justify-center py-12">
        <div class="size-8 rounded-full border-[3px] border-[#195850]/40 border-t-[#35BEAD] animate-spin" />
      </div>

      <!-- Existing Application Status -->
      <div v-else-if="existingApplication && !showForm" class="flex flex-col items-center justify-center py-12 gap-4">
        <div
          class="flex size-16 items-center justify-center rounded-full"
          :class="existingApplication.status === 'approved' ? 'bg-cnx-success/10' : existingApplication.status === 'declined' ? 'bg-cnx-error/10' : 'bg-cnx-warning/10'"
        >
          <CheckCircle2 v-if="existingApplication.status === 'approved'" class="size-8 text-cnx-success" />
          <XCircle v-else-if="existingApplication.status === 'declined'" class="size-8 text-cnx-error" />
          <Clock v-else class="size-8 text-cnx-warning" />
        </div>
        <h2 class="text-lg font-bold text-white">{{ t('questionnaire.approvedTitle') }}</h2>
        <div class="flex flex-col items-center gap-1 text-sm text-white/60">
          <p>{{ t('questionnaire.status') }}: <span class="font-semibold text-white capitalize">{{ existingApplication.status }}</span></p>
          <p>{{ t('questionnaire.submittedAt') }}: {{ formatDate(existingApplication.createdAt) }}</p>
        </div>
        <p v-if="existingApplication.status === 'declined' && existingApplication.declineReason" class="text-sm text-cnx-error text-center max-w-md">
          {{ existingApplication.declineReason }}
        </p>

        <!-- Submitted answers table -->
        <div v-if="submittedSections.length > 0" class="w-full max-w-[640px] mt-6 flex flex-col gap-6">
          <div v-for="section in submittedSections" :key="section.title" class="rounded-2xl border border-cnx-card-border bg-[rgba(0,71,80,0.2)] overflow-hidden">
            <div class="px-4 py-3 border-b border-cnx-card-border bg-[rgba(0,71,80,0.3)]">
              <h3 class="text-sm font-semibold text-[#A3E5D9]">{{ section.title }}</h3>
            </div>
            <div class="divide-y divide-[#002F35]">
              <div v-for="row in section.rows" :key="row.label" class="flex flex-col md:flex-row px-4 py-3 gap-1 md:gap-4">
                <span class="text-xs text-white/50 md:w-[240px] md:shrink-0">{{ row.label }}</span>
                <span class="text-sm text-white font-medium">{{ row.value }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="flex flex-col items-center gap-3 mt-4">
          <button
            v-if="canResubmit"
            class="flex h-10 items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end px-8 text-sm font-semibold text-white transition-all hover:brightness-110"
            @click="startResubmit"
          >
            {{ t('questionnaire.resubmit') }}
          </button>
          <NuxtLink
            to="/profile"
            class="flex h-10 items-center justify-center rounded-xl border border-[#A3E5D9] px-8 text-sm font-semibold text-white transition-all hover:bg-[#A3E5D9]/10"
          >
            {{ t('questionnaire.backToProfile') }}
          </NuxtLink>
        </div>
      </div>

      <!-- Success (after submit) -->
      <div v-else-if="successMessage" class="flex flex-col items-center justify-center py-12 gap-4">
        <div class="flex size-16 items-center justify-center rounded-full bg-cnx-success/10">
          <svg class="size-8 text-cnx-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 class="text-lg font-semibold text-white">{{ successMessage }}</h2>
        <NuxtLink
          to="/profile"
          class="mt-4 flex h-10 items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end px-6 text-sm font-semibold text-white transition-all hover:brightness-110"
        >
          {{ t('questionnaire.backToProfile') }}
        </NuxtLink>
      </div>

      <!-- Form -->
      <template v-else-if="currentStep">
        <div class="mx-auto max-w-[640px]">
          <!-- Step Header -->
          <div class="mb-6">
            <h1 class="text-lg md:text-xl font-semibold text-white">{{ currentStep.title }}</h1>
            <p v-if="totalSteps > 1" class="mt-1 text-sm text-white/50">
              {{ t('questionnaire.stepOf', { current: currentStepIndex + 1, total: totalSteps }) }}
            </p>
          </div>

          <!-- Info field -->
          <div v-if="infoField" class="mb-6 rounded-xl border border-[#A3E5D9]/20 bg-cnx-input-bg/50 p-4">
            <p class="text-sm text-[#A3E5D9]">{{ t('questionnaire.requiredNote') }}</p>
          </div>

          <!-- Fields -->
          <div class="flex flex-col gap-5">
            <div v-for="field in visibleFields" :key="field.key" class="flex flex-col gap-1.5">
              <label class="text-sm text-white">
                {{ stripHtml(field.label) }}
              </label>

              <!-- Choice field -->
              <GradientSelect
                v-if="field.fieldType === 'choice'"
                :model-value="answers[field.key]"
                :placeholder="t('questionnaire.selectPlaceholder')"
                @update:model-value="answers[field.key] = $event"
              >
                <option
                  v-for="(choice, ci) in field.choices"
                  :key="ci"
                  :value="String(choice)"
                  class="bg-cnx-dark text-white"
                >
                  {{ field.choiceLabels[ci] || choice }}
                </option>
              </GradientSelect>

              <!-- Country field -->
              <GradientSelect
                v-else-if="field.fieldType === 'country'"
                :model-value="answers[field.key]"
                :placeholder="t('questionnaire.selectCountryPlaceholder')"
                @update:model-value="answers[field.key] = $event"
              >
                <option
                  v-for="country in countries"
                  :key="country.value"
                  :value="country.value"
                  class="bg-cnx-dark text-white"
                >
                  {{ country.label }}
                </option>
              </GradientSelect>

              <!-- Text / Number field -->
              <GradientInput
                v-else
                :model-value="answers[field.key]"
                :placeholder="field.placeholder ? stripHtml(field.placeholder) : ''"
                :type="field.fieldType === 'number' ? 'number' : 'text'"
                @update:model-value="answers[field.key] = $event"
              />
            </div>
          </div>

          <!-- Error -->
          <p v-if="error" class="mt-4 text-sm text-red-400">{{ error }}</p>

          <!-- Actions -->
          <div class="mt-8 flex gap-3">
            <button
              v-if="!isFirstStep"
              type="button"
              class="flex h-12 flex-1 items-center justify-center rounded-xl border border-[#A3E5D9] text-sm font-semibold text-white transition-colors hover:bg-[#A3E5D9]/10"
              @click="handleBack"
            >
              {{ t('questionnaire.back') }}
            </button>
            <button
              type="button"
              class="flex h-12 flex-1 items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110"
              :class="!isStepValid || submitting ? 'opacity-40 cursor-not-allowed' : ''"
              :disabled="!isStepValid || submitting"
              @click="handleSubmit"
            >
              <template v-if="submitting">
                <div class="size-5 rounded-full border-2 border-white/40 border-t-white animate-spin mr-2" />
              </template>
              {{ isLastStep ? t('questionnaire.submit') : t('questionnaire.next') }}
            </button>
          </div>
        </div>
      </template>

      <!-- No config -->
      <div v-else class="flex items-center justify-center py-12">
        <p class="text-white/60">{{ error || t('questionnaire.noData') }}</p>
      </div>
    </div>
  </div>
</template>
