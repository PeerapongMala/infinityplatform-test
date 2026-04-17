<script setup lang="ts">
import { X, Check, ChevronDown } from 'lucide-vue-next'
import { countries } from '~/data/countries'
import { API_BASE } from '~/constants/api'

const { t } = useI18n()

interface Props {
  currentPhone?: string
}

const props = withDefaults(defineProps<Props>(), {
  currentPhone: '',
})

const emit = defineEmits<{
  close: []
  saved: []
}>()

onMounted(() => (document.body.style.overflow = 'hidden'))
onUnmounted(() => {
  document.body.style.overflow = ''
  if (resendTimer) clearInterval(resendTimer)
})

const { authFetch } = useAuthFetch()

type Step = 'form' | 'pin'

const step = ref<Step>('form')
const newPhone = ref('')
const reason = ref('')
const sendPinVia = ref('email')
const countryCode = ref('+66')
const pinBoxes = ref(['', '', '', ''])

// Country dial codes from countries data
const dialCodes = computed(() => {
  const seen = new Set<string>()
  return countries
    .filter(c => c.dialCode && !seen.has(c.dialCode) && seen.add(c.dialCode))
    .map(c => ({ label: `${c.dialCode}`, value: c.dialCode }))
})

// Phone: digits only (allows leading 0)
function handlePhoneInput(event: Event) {
  const input = event.target as HTMLInputElement
  input.value = input.value.replace(/[^0-9]/g, '')
  newPhone.value = input.value
}

// Reason: English only
function handleReasonInput(event: Event) {
  const input = event.target as HTMLInputElement
  input.value = input.value.replace(/[^a-zA-Z0-9\s.,!?;:'"()\-_@#&]/g, '')
  reason.value = input.value
}
const submitting = ref(false)
const error = ref<string | null>(null)
const success = ref(false)

// Resend timer
const resendSeconds = ref(0)
let resendTimer: ReturnType<typeof setInterval> | null = null

function startResendTimer() {
  resendSeconds.value = 40
  if (resendTimer) clearInterval(resendTimer)
  resendTimer = setInterval(() => {
    if (resendSeconds.value > 0) resendSeconds.value--
    else {
      clearInterval(resendTimer!)
      resendTimer = null
    }
  }, 1000)
}

const pin = computed(() => pinBoxes.value.join(''))
// Phone validation: 7-15 digits
// Strip leading zeros for API (e.g. 0856745562 → 856745562)
const phoneDigits = computed(() => newPhone.value.replace(/^0+/, ''))
// Full international format: +66856745562
const fullPhone = computed(() => `${countryCode.value}${phoneDigits.value}`)
// Validate: must match +1234567890 pattern (+ followed by 7-15 digits)
const isValidPhone = computed(() => /^\+\d{7,15}$/.test(fullPhone.value))
const phoneError = computed(() => {
  if (!newPhone.value.trim()) return ''
  if (phoneDigits.value.length < 7) return t('profile.changeMobile.phoneMinDigits')
  if (phoneDigits.value.length > 15) return t('profile.changeMobile.phoneMaxDigits')
  return ''
})

const canContinue = computed(() => newPhone.value.trim() !== '' && isValidPhone.value && reason.value.trim() !== '')
const canSubmit = computed(() => pin.value.length === 4)

function parseError(e: unknown, fallback: string): string {
  const data = (e as Record<string, any>)?.data
  if (data?.errors) {
    if (Array.isArray(data.errors)) return data.errors[0] || data.message || fallback
    if (data.errors?.children) {
      const children = data.errors.children
      for (const field in children) {
        if (children[field]?.errors?.[0]) return children[field].errors[0]
      }
      return data.message || fallback
    }
    return data.message || fallback
  }
  return data?.message || (e as Record<string, any>)?.message || fallback
}

// Template refs for OTP inputs
const pinRefs = ref<any[]>([])

function handlePinInput(index: number, event: Event) {
  const input = event.target as HTMLInputElement
  const val = input.value.slice(-1)
  pinBoxes.value[index] = val
  if (val && index < 3) pinRefs.value[index + 1]?.focus()
}

function handlePinKeydown(index: number, event: KeyboardEvent) {
  if (event.key === 'Backspace' && !pinBoxes.value[index] && index > 0) {
    pinBoxes.value[index - 1] = ''
    pinRefs.value[index - 1]?.focus()
  }
}

function handlePinPaste(event: ClipboardEvent) {
  event.preventDefault()
  const text = event.clipboardData?.getData('text') ?? ''
  const digits = text.replace(/\s/g, '').slice(0, 4)
  for (let i = 0; i < 4; i++) {
    pinBoxes.value[i] = digits[i] ?? ''
  }
  const focusIndex = Math.min(digits.length, 3)
  nextTick(() => pinRefs.value[focusIndex]?.focus())
}

// Step 1 → send PIN
const handleContinue = async () => {
  if (!canContinue.value || submitting.value) return
  submitting.value = true
  error.value = null
  try {
    await authFetch(`${API_BASE}/pin/send`, {
      method: 'POST',
      body: { action: 'changePhone' },
    })
    step.value = 'pin'
    startResendTimer()
  }
  catch (e: any) {
    error.value = parseError(e, t('profile.changeMobile.pinNotValid'))
  }
  finally {
    submitting.value = false
  }
}

// Resend PIN
const handleResend = async () => {
  if (resendSeconds.value > 0 || submitting.value) return
  submitting.value = true
  error.value = null
  try {
    await authFetch(`${API_BASE}/pin/send`, {
      method: 'POST',
      body: { action: 'changePhone' },
    })
    startResendTimer()
  }
  catch (e: any) {
    error.value = parseError(e, t('profile.changeMobile.pinNotValid'))
  }
  finally {
    submitting.value = false
  }
}

// Step 2 → submit
const handleSubmit = async () => {
  if (!canSubmit.value || submitting.value) return
  submitting.value = true
  error.value = null
  try {
    await authFetch(`${API_BASE}/profile/change-phone`, {
      method: 'POST',
      body: { phone: fullPhone.value, pin: pin.value },
    })
    emit('saved')
    success.value = true
  }
  catch (e: any) {
    error.value = parseError(e, t('profile.changeMobile.pinNotValid'))
  }
  finally {
    submitting.value = false
  }
}

const goBack = () => {
  error.value = null
  step.value = 'form'
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        class="fixed inset-0 z-[100] flex justify-center overflow-y-auto bg-[rgba(29,29,31,0.4)] backdrop-blur-[2.5px]"
        :class="success ? 'items-center' : 'items-end md:items-center pb-8 md:pb-0'"
        @click.self="emit('close')"
      >
        <!-- Success Screen -->
        <div
          v-if="success"
          class="flex w-full max-w-full md:max-w-[480px] flex-col items-center gap-6 rounded-[36px] border border-white/20 bg-gradient-to-br from-[#0d2a2e] to-[#071a1e] backdrop-blur-[17px] px-9 pt-9 pb-12 mx-4 cursor-pointer select-none"
          @click="emit('close')"
        >
          <img src="~/assets/images/icon-checkmark.png" alt="Success" class="size-[60px]" />
          <h2 class="text-2xl font-semibold text-white tracking-wide uppercase text-center">
            {{ t('profile.changeMobile.successTitle') }}
          </h2>
          <p class="text-sm text-white text-center">
            {{ t('profile.changeMobile.successMessage') }}
          </p>
        </div>

        <div
          v-else
          class="flex w-full max-w-full md:max-w-[604px] max-h-[90vh] overflow-y-auto flex-col gap-6 rounded-t-2xl md:rounded-[24px] bg-gradient-to-br from-[#0d2a2e] to-[#071a1e] backdrop-blur-[17px] p-4 md:p-6 mx-0 md:mx-4"
          @click.stop
        >
          <!-- Header -->
          <div class="flex items-center justify-between">
            <span class="text-lg font-semibold uppercase text-[#A3E5D9]">
              {{ step === 'pin' ? t('profile.changeMobile.pinHeading') : t('profile.changeMobile.heading') }}
            </span>
            <button class="text-white transition-colors hover:text-white/70" @click="emit('close')">
              <X class="size-5" :stroke-width="1.5" />
            </button>
          </div>

          <!-- Step: form -->
          <template v-if="step === 'form'">
            <div class="flex flex-col gap-6">
              <!-- Current Phone (Read-only) -->
              <div class="flex flex-col gap-1">
                <label class="text-sm text-white">{{ t('profile.changeMobile.currentPhoneLabel') }}</label>
                <div class="rounded-[12px] border border-cnx-card-border bg-[rgba(163,229,217,0.1)]">
                  <input
                    :value="currentPhone"
                    readonly
                    class="h-10 w-full rounded-[12px] bg-transparent px-4 text-sm text-white outline-none cursor-default"
                  />
                </div>
              </div>

              <!-- New Phone (with country code picker) -->
              <div class="flex flex-col gap-1">
                <label class="text-sm text-white">{{ t('profile.changeMobile.newPhoneLabel') }}</label>
                <div class="flex gap-2">
                  <!-- Country Code Picker -->
                  <div class="w-[82px] shrink-0 rounded-[12px] border border-cnx-card-border bg-cnx-input-bg">
                    <div class="relative">
                      <select
                        v-model="countryCode"
                        class="h-10 w-full appearance-none rounded-[12px] bg-transparent pl-4 pr-7 text-sm text-white outline-none"
                      >
                        <option v-for="dc in dialCodes" :key="dc.value" :value="dc.value" class="bg-cnx-dark">{{ dc.label }}</option>
                      </select>
                      <ChevronDown class="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-white/50" />
                    </div>
                  </div>
                  <!-- Phone Input -->
                  <div class="flex-1 rounded-[12px] border border-cnx-card-border bg-cnx-input-bg">
                    <input
                      :value="newPhone"
                      type="tel"
                      inputmode="numeric"
                      :placeholder="t('profile.changeMobile.newPhonePlaceholder')"
                      class="h-10 w-full rounded-[12px] bg-transparent px-4 text-sm text-white placeholder:text-white/50 outline-none"
                      @input="handlePhoneInput"
                    />
                  </div>
                </div>
                <span v-if="phoneError" class="text-xs text-cnx-error mt-1">{{ phoneError }}</span>
              </div>

              <!-- Reason -->
              <div class="flex flex-col gap-1">
                <label class="text-sm text-white">{{ t('profile.changeMobile.reasonLabel') }}</label>
                <div class="rounded-[12px] border border-cnx-card-border bg-cnx-input-bg">
                  <input
                    :value="reason"
                    type="text"
                    :placeholder="t('profile.changeMobile.reasonPlaceholder')"
                    class="h-10 w-full rounded-[12px] bg-transparent px-4 text-sm text-white placeholder:text-white/50 outline-none"
                    @input="handleReasonInput"
                  />
                </div>
              </div>

              <!-- Send PIN via (Email only) -->
              <div class="flex flex-col gap-1">
                <label class="text-sm text-white">{{ t('profile.changeMobile.sendPinViaLabel') }}</label>
                <div class="rounded-[12px] border border-cnx-card-border bg-cnx-input-bg">
                  <input
                    value="Email"
                    readonly
                    class="h-10 w-full rounded-[12px] bg-transparent px-4 text-sm text-white outline-none cursor-default"
                  />
                </div>
              </div>
            </div>

            <!-- Error -->
            <div v-if="error" class="rounded-xl border border-cnx-error/30 bg-cnx-error/10 px-4 py-3 text-sm text-cnx-error">
              {{ error }}
            </div>

            <!-- Footer -->
            <div class="flex flex-col-reverse md:flex-row gap-3 md:gap-6 border-t border-cnx-card-border pt-6">
              <button
                class="flex h-[48px] md:h-10 w-full md:flex-1 items-center justify-center rounded-[12px] border border-[#A3E5D9] text-sm font-semibold text-white transition-colors hover:bg-white/5"
                :disabled="submitting"
                @click="emit('close')"
              >
                {{ t('profile.changeMobile.cancel') }}
              </button>
              <button
                class="flex h-[48px] md:h-10 w-full md:flex-1 items-center justify-center rounded-[12px] bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100"
                :disabled="!canContinue || submitting"
                @click="handleContinue"
              >
                {{ submitting ? t('profile.changeMobile.sending') : t('profile.changeMobile.continue') }}
              </button>
            </div>
          </template>

          <!-- Step: pin -->
          <template v-else-if="step === 'pin'">
            <div class="flex flex-col items-center gap-6">
              <p class="text-sm text-white text-center">
                {{ t('profile.changeMobile.pinDescription') }}
                {{ t('profile.changeMobile.pinInstruction') }}
              </p>

              <!-- 4-box OTP input -->
              <div class="flex flex-col items-center gap-3">
                <label class="text-sm font-medium text-white text-center">{{ t('profile.changeMobile.enterPinLabel') }}</label>
                <div class="flex gap-4">
                  <input
                    v-for="(_, i) in pinBoxes"
                    :key="i"
                    :ref="(el: any) => { if (el) pinRefs[i] = el as HTMLInputElement }"
                    :value="pinBoxes[i]"
                    type="text"
                    maxlength="1"
                    class="size-16 rounded-[14px] border border-white bg-transparent text-center text-lg font-semibold text-white outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] transition-opacity"
                    :class="pinBoxes[i] ? 'opacity-100' : 'opacity-50'"
                    @input="handlePinInput(i, $event)"
                    @keydown="handlePinKeydown(i, $event)"
                    @paste="handlePinPaste($event)"
                  />
                </div>
              </div>

              <!-- Resend -->
              <button
                class="text-sm font-semibold transition-colors"
                :class="resendSeconds > 0 ? 'text-cnx-gray cursor-default' : 'text-cnx-teal hover:text-cnx-primary-light'"
                :disabled="resendSeconds > 0 || submitting"
                @click="handleResend"
              >
                {{ t('profile.changeMobile.resendPin') }}<span v-if="resendSeconds > 0"> ({{ resendSeconds }}s)</span>
              </button>
            </div>

            <!-- Error -->
            <div v-if="error" class="rounded-xl border border-cnx-error/30 bg-cnx-error/10 px-4 py-3 text-sm text-cnx-error">
              {{ error }}
            </div>

            <!-- Footer -->
            <div class="flex gap-4 border-t border-cnx-card-border pt-6">
              <button
                class="flex h-10 flex-1 items-center justify-center rounded-[12px] border border-cnx-primary-light text-sm font-semibold text-white transition-colors hover:bg-white/5"
                :disabled="submitting"
                @click="goBack"
              >
                {{ t('profile.changeMobile.back') }}
              </button>
              <button
                class="flex h-10 flex-1 items-center justify-center rounded-[12px] bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100"
                :disabled="!canSubmit || submitting"
                @click="handleSubmit"
              >
                {{ submitting ? t('profile.changeMobile.submitting') : t('profile.changeMobile.continue') }}
              </button>
            </div>
          </template>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
