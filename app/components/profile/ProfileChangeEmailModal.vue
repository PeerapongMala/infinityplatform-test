<script setup lang="ts">
import { X, Check } from 'lucide-vue-next'
import { API_BASE } from '~/constants/api'

interface Props {
  currentEmail?: string
  requireNewEmailVerification?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  currentEmail: '',
  requireNewEmailVerification: false,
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

type Step = 'form' | 'old-pin' | 'new-pin'

const step = ref<Step>('form')
const form = reactive({ newEmail: '', reason: '', sendPinVia: 'email' })
const oldPinBoxes = ref(['', '', '', ''])
const newPinBoxes = ref(['', '', '', ''])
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

const oldPin = computed(() => oldPinBoxes.value.join(''))
const newPin = computed(() => newPinBoxes.value.join(''))

const canContinue = computed(() => form.newEmail.trim() !== '' && form.reason.trim() !== '')
const canSubmitOldPin = computed(() => oldPin.value.trim().length > 0)
const canSubmitNewPin = computed(() => newPin.value.trim().length > 0)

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
const oldPinRefs = ref<HTMLInputElement[]>([])
const newPinRefs = ref<HTMLInputElement[]>([])

// OTP input handling
function handlePinInput(boxes: string[], refs: HTMLInputElement[], index: number, event: Event) {
  const input = event.target as HTMLInputElement
  const val = input.value.slice(-1)
  boxes[index] = val
  if (val && index < 3) refs[index + 1]?.focus()
}

function handlePinKeydown(boxes: string[], refs: HTMLInputElement[], index: number, event: KeyboardEvent) {
  if (event.key === 'Backspace' && !boxes[index] && index > 0) {
    boxes[index - 1] = ''
    refs[index - 1]?.focus()
  }
}

function handlePinPaste(boxes: string[], refs: HTMLInputElement[], event: ClipboardEvent) {
  event.preventDefault()
  const text = event.clipboardData?.getData('text') ?? ''
  const digits = text.replace(/\s/g, '').slice(0, 4)
  for (let i = 0; i < 4; i++) {
    boxes[i] = digits[i] ?? ''
  }
  const focusIndex = Math.min(digits.length, 3)
  nextTick(() => refs[focusIndex]?.focus())
}

// Step 1 → send PIN to old email
const handleContinue = async () => {
  if (!canContinue.value || submitting.value) return
  submitting.value = true
  error.value = null
  try {
    await authFetch(`${API_BASE}/pin/send`, {
      method: 'POST',
      body: { action: 'changeEmail' },
    })
    step.value = 'old-pin'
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
    const action = step.value === 'new-pin' ? 'changeEmailNewEmailVerification' : 'changeEmail'
    const body: Record<string, string> = { action }
    if (step.value === 'new-pin') body.recipientEmail = form.newEmail
    await authFetch(`${API_BASE}/pin/send`, { method: 'POST', body })
    startResendTimer()
  }
  catch (e: any) {
    error.value = parseError(e, 'Failed to resend PIN')
  }
  finally {
    submitting.value = false
  }
}

// Step 2 → verify old PIN, optionally send PIN to new email
const handleOldPin = async () => {
  if (!canSubmitOldPin.value || submitting.value) return
  submitting.value = true
  error.value = null
  try {
    if (props.requireNewEmailVerification) {
      await authFetch(`${API_BASE}/pin/send`, {
        method: 'POST',
        body: { action: 'changeEmailNewEmailVerification', recipientEmail: form.newEmail },
      })
      step.value = 'new-pin'
      newPinBoxes.value = ['', '', '', '']
      startResendTimer()
    }
    else {
      await submitChange()
    }
  }
  catch (e: any) {
    error.value = parseError(e, 'Failed to verify PIN')
  }
  finally {
    submitting.value = false
  }
}

// Step 3 → verify new PIN and submit
const handleNewPin = async () => {
  if (!canSubmitNewPin.value || submitting.value) return
  submitting.value = true
  error.value = null
  try {
    await submitChange()
  }
  catch (e: any) {
    error.value = parseError(e, 'Failed to change email')
  }
  finally {
    submitting.value = false
  }
}

async function submitChange() {
  await authFetch(`${API_BASE}/profile/change-email`, {
    method: 'POST',
    body: {
      email: form.newEmail,
      reason: form.reason,
      pin: oldPin.value,
      ...(props.requireNewEmailVerification ? { newEmailPin: newPin.value } : {}),
    },
  })
  emit('saved')
  success.value = true
}

const goBack = () => {
  error.value = null
  if (step.value === 'old-pin') step.value = 'form'
  else if (step.value === 'new-pin') step.value = 'old-pin'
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
            Your new email request has been submitted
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
              {{ step === 'old-pin' || step === 'new-pin' ? 'PIN CONFIRMATION' : 'REQUEST TO CHANGE EMAIL' }}
            </span>
            <button class="text-white transition-colors hover:text-white/70" @click="emit('close')">
              <X class="size-5" :stroke-width="1.5" />
            </button>
          </div>

          <!-- Step: form -->
          <template v-if="step === 'form'">
            <div class="flex flex-col gap-4">
              <!-- Current Email -->
              <div class="flex flex-col gap-1">
                <label class="text-sm text-white">Current Email Address</label>
                <div class="rounded-[12px] p-px bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]">
                  <div class="bg-[#092a30] rounded-[11px]">
                    <input
                      :value="currentEmail"
                      readonly
                      class="h-10 w-full rounded-[11px] bg-transparent px-4 text-sm text-white/70 outline-none cursor-default"
                    />
                  </div>
                </div>
              </div>

              <!-- New Email -->
              <div class="flex flex-col gap-1">
                <label class="text-sm text-white">New Email Address</label>
                <div class="rounded-[12px] p-px bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]">
                  <div class="bg-[#092a30] rounded-[11px]">
                    <input
                      v-model="form.newEmail"
                      type="email"
                      placeholder="Enter your new email"
                      autocomplete="email"
                      class="h-10 w-full rounded-[11px] bg-transparent px-4 text-sm text-white placeholder:text-white/50 outline-none"
                    />
                  </div>
                </div>
              </div>

              <!-- Reason -->
              <div class="flex flex-col gap-1">
                <label class="text-sm text-white">Reason</label>
                <div class="rounded-[12px] p-px bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]">
                  <div class="bg-[#092a30] rounded-[11px]">
                    <input
                      v-model="form.reason"
                      type="text"
                      placeholder="Please clarify the reason for changing the email"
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
                class="flex h-11 flex-1 items-center justify-center rounded-full border border-white/30 text-sm font-semibold text-white transition-colors hover:bg-white/5"
                :disabled="submitting"
                @click="emit('close')"
              >
                Cancel
              </button>
              <button
                class="flex h-11 flex-1 items-center justify-center rounded-full bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100"
                :disabled="!canContinue || submitting"
                @click="handleContinue"
              >
                {{ submitting ? 'Sending...' : 'Continue' }}
              </button>
            </div>
          </template>

          <!-- Step: old-pin -->
          <template v-else-if="step === 'old-pin'">
            <div class="flex flex-col items-center gap-6">
              <p class="text-sm text-white text-center">
                We have sent a confirmation PIN to your current email
                <span class="font-medium">{{ currentEmail }}</span>.
                Please enter it below.
              </p>

              <!-- 4-box OTP input -->
              <div class="flex flex-col items-center gap-3">
                <label class="text-sm font-medium text-white text-center">Enter the PIN</label>
                <div class="flex gap-4">
                  <input
                    v-for="(_, i) in oldPinBoxes"
                    :key="i"
                    :ref="(el) => { if (el) oldPinRefs[i] = el as HTMLInputElement }"
                    :value="oldPinBoxes[i]"
                    type="text"
                    maxlength="1"
                    class="size-16 rounded-[14px] border border-white bg-transparent text-center text-lg font-semibold text-white outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] transition-opacity"
                    :class="oldPinBoxes[i] ? 'opacity-100' : 'opacity-50'"
                    @input="handlePinInput(oldPinBoxes, oldPinRefs, i, $event)"
                    @keydown="handlePinKeydown(oldPinBoxes, oldPinRefs, i, $event)"
                    @paste="handlePinPaste(oldPinBoxes, oldPinRefs, $event)"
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
                :disabled="!canSubmitOldPin || submitting"
                @click="handleOldPin"
              >
                {{ submitting ? 'Verifying...' : 'Continue' }}
              </button>
            </div>
          </template>

          <!-- Step: new-pin -->
          <template v-else-if="step === 'new-pin'">
            <div class="flex flex-col items-center gap-6">
              <p class="text-sm text-white text-center">
                We have sent a confirmation PIN to your new email
                <span class="font-medium">{{ form.newEmail }}</span>.
                Please enter it below.
              </p>

              <!-- 4-box OTP input -->
              <div class="flex flex-col items-center gap-3">
                <label class="text-sm font-medium text-white text-center">Enter the PIN</label>
                <div class="flex gap-4">
                  <input
                    v-for="(_, i) in newPinBoxes"
                    :key="i"
                    :ref="(el) => { if (el) newPinRefs[i] = el as HTMLInputElement }"
                    :value="newPinBoxes[i]"
                    type="text"
                    maxlength="1"
                    class="size-16 rounded-[14px] border border-white bg-transparent text-center text-lg font-semibold text-white outline-none shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] transition-opacity"
                    :class="newPinBoxes[i] ? 'opacity-100' : 'opacity-50'"
                    @input="handlePinInput(newPinBoxes, newPinRefs, i, $event)"
                    @keydown="handlePinKeydown(newPinBoxes, newPinRefs, i, $event)"
                    @paste="handlePinPaste(newPinBoxes, newPinRefs, $event)"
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
                :disabled="!canSubmitNewPin || submitting"
                @click="handleNewPin"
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
