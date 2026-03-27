<script setup lang="ts">
import { X, Check } from 'lucide-vue-next'
import { API_BASE } from '~/constants/api'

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
const pinBoxes = ref(['', '', '', ''])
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
const canContinue = computed(() => newPhone.value.trim() !== '')
const canSubmit = computed(() => pin.value.length === 4)

function parseError(e: any, fallback: string): string {
  const data = e?.data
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
  return data?.message || e?.message || fallback
}

// Template refs for OTP inputs
const pinRefs = ref<HTMLInputElement[]>([])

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
    error.value = parseError(e, 'Failed to send PIN')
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
    error.value = parseError(e, 'Failed to resend PIN')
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
      body: { phone: newPhone.value, pin: pin.value },
    })
    emit('saved')
    success.value = true
  }
  catch (e: any) {
    error.value = parseError(e, 'Failed to change mobile number')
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
        class="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(29,29,31,0.4)] backdrop-blur-[2.5px]"
        @click.self="emit('close')"
      >
        <!-- Success Screen -->
        <div
          v-if="success"
          class="flex w-full max-w-full md:max-w-[480px] flex-col items-center gap-4 rounded-t-2xl md:rounded-2xl bg-gradient-to-br from-[#0d2a2e] to-[#071a1e] px-6 py-8 md:px-10 md:py-10 mx-0 md:mx-4 cursor-pointer select-none"
          @click="emit('close')"
        >
          <div class="flex size-14 items-center justify-center rounded-full border-2 border-cnx-teal">
            <Check class="size-7 text-cnx-teal" :stroke-width="2.5" />
          </div>
          <h2 class="text-xl font-bold text-white tracking-wide uppercase text-center">
            SUBMITTED REQUEST
          </h2>
          <p class="text-sm text-cnx-gray-light text-center">
            Your new mobile number request has been submitted
          </p>
        </div>

        <div
          v-else
          class="flex w-full max-w-full md:max-w-[560px] flex-col gap-6 rounded-t-2xl md:rounded-2xl bg-gradient-to-br from-[#0d2a2e] to-[#071a1e] p-4 md:p-6 mx-0 md:mx-4"
          @click.stop
        >
          <!-- Header -->
          <div class="flex items-center justify-between">
            <span class="text-base font-semibold uppercase text-white">
              {{ step === 'pin' ? 'PIN CONFIRMATION' : 'REQUEST TO CHANGE MOBILE' }}
            </span>
            <button class="text-white transition-colors hover:text-white/70" @click="emit('close')">
              <X class="size-5" :stroke-width="1.5" />
            </button>
          </div>

          <!-- Step: form -->
          <template v-if="step === 'form'">
            <div class="flex flex-col gap-4">
              <!-- Current Phone -->
              <div class="flex flex-col gap-1">
                <label class="text-sm text-white">Current Mobile Number</label>
                <div class="rounded-[12px] p-px bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]">
                  <div class="bg-[#092a30] rounded-[11px]">
                    <input
                      :value="currentPhone"
                      readonly
                      class="h-10 w-full rounded-[11px] bg-transparent px-4 text-sm text-white/70 outline-none cursor-default"
                    />
                  </div>
                </div>
              </div>

              <!-- New Phone -->
              <div class="flex flex-col gap-1">
                <label class="text-sm text-white">New Mobile Number</label>
                <div class="rounded-[12px] p-px bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]">
                  <div class="bg-[#092a30] rounded-[11px]">
                    <input
                      v-model="newPhone"
                      type="tel"
                      placeholder="Enter your new mobile number"
                      class="h-10 w-full rounded-[11px] bg-transparent px-4 text-sm text-white placeholder:text-white/50 outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            <!-- Error -->
            <div v-if="error" class="rounded-xl border border-cnx-error/30 bg-cnx-error/10 px-4 py-3 text-sm text-cnx-error">
              {{ error }}
            </div>

            <!-- Footer -->
            <div class="flex gap-4">
              <button
                class="flex h-10 flex-1 items-center justify-center rounded-[12px] border border-cnx-primary-light text-sm font-semibold text-white transition-colors hover:bg-white/5"
                :disabled="submitting"
                @click="emit('close')"
              >
                Cancel
              </button>
              <button
                class="flex h-10 flex-1 items-center justify-center rounded-[12px] bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100"
                :disabled="!canContinue || submitting"
                @click="handleContinue"
              >
                {{ submitting ? 'Sending...' : 'Continue' }}
              </button>
            </div>
          </template>

          <!-- Step: pin -->
          <template v-else-if="step === 'pin'">
            <div class="flex flex-col items-center gap-6">
              <p class="text-sm text-white text-center">
                We have sent a confirmation PIN to your current email.
                Please enter it below.
              </p>

              <!-- 4-box OTP input -->
              <div class="flex flex-col items-center gap-3">
                <label class="text-sm font-medium text-white text-center">Enter the PIN</label>
                <div class="flex gap-4">
                  <input
                    v-for="(_, i) in pinBoxes"
                    :key="i"
                    :ref="(el) => { if (el) pinRefs[i] = el as HTMLInputElement }"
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
                Resend PIN<span v-if="resendSeconds > 0"> ({{ resendSeconds }}s)</span>
              </button>
            </div>

            <!-- Error -->
            <div v-if="error" class="rounded-xl border border-cnx-error/30 bg-cnx-error/10 px-4 py-3 text-sm text-cnx-error">
              {{ error }}
            </div>

            <!-- Footer -->
            <div class="flex gap-4 border-t border-[#002f35] pt-6">
              <button
                class="flex h-10 flex-1 items-center justify-center rounded-[12px] border border-cnx-primary-light text-sm font-semibold text-white transition-colors hover:bg-white/5"
                :disabled="submitting"
                @click="goBack"
              >
                Back
              </button>
              <button
                class="flex h-10 flex-1 items-center justify-center rounded-[12px] bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100"
                :disabled="!canSubmit || submitting"
                @click="handleSubmit"
              >
                {{ submitting ? 'Submitting...' : 'Continue' }}
              </button>
            </div>
          </template>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
