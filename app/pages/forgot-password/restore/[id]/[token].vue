<script setup lang="ts">
import { Eye, EyeOff, Loader2, Check, X } from 'lucide-vue-next'
import { authApi } from '~/services/api/auth'

definePageMeta({
  layout: 'auth',
  middleware: 'guest',
})

const { t } = useI18n()
const route = useRoute()

const resetId = route.params.id as string
const resetToken = route.params.token as string

// ── State ──
const email = ref('')
const pageLoading = ref(true)
const pageError = ref<string | null>(null)

const otpDigits = ref<string[]>(['', '', '', '', '', ''])
const otpInputRefs = ref<(HTMLInputElement | null)[]>([])
const newPassword = ref('')
const confirmPassword = ref('')
const showNewPassword = ref(false)
const showConfirmPassword = ref(false)
const resetLoading = ref(false)
const otpError = ref('')
const newPasswordError = ref('')
const confirmPasswordError = ref('')
const formError = ref<string | null>(null)
const resetSuccess = ref(false)

// ── Password rules ──
const passwordRules = computed(() => [
  { key: 'minLength', label: t('forgotPassword.rule.minLength'), valid: newPassword.value.length >= 8 },
  { key: 'lowercase', label: t('forgotPassword.rule.lowercase'), valid: /[a-z]/.test(newPassword.value) },
  { key: 'uppercase', label: t('forgotPassword.rule.uppercase'), valid: /[A-Z]/.test(newPassword.value) },
  { key: 'digit', label: t('forgotPassword.rule.digit'), valid: /\d/.test(newPassword.value) },
  { key: 'special', label: t('forgotPassword.rule.special'), valid: /[!@#$%^&*()\-+=\[\]{}|\\,.;:]/.test(newPassword.value), hasInfo: true },
])
const allRulesValid = computed(() => passwordRules.value.every(r => r.valid))

// ── OTP input handling ──
function onOtpInput(index: number, event: Event) {
  const input = event.target as HTMLInputElement
  const value = input.value
  if (value && !/^[a-zA-Z0-9]$/.test(value)) {
    otpDigits.value[index] = ''
    return
  }
  otpDigits.value[index] = value
  if (value && index < 5) {
    otpInputRefs.value[index + 1]?.focus()
  }
}

function onOtpKeydown(index: number, event: KeyboardEvent) {
  if (event.key === 'Backspace' && !otpDigits.value[index] && index > 0) {
    otpInputRefs.value[index - 1]?.focus()
  }
}

function onOtpPaste(event: ClipboardEvent) {
  event.preventDefault()
  const pastedData = event.clipboardData?.getData('text') || ''
  const digits = pastedData.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6)
  for (let i = 0; i < 6; i++) {
    otpDigits.value[i] = digits[i] || ''
  }
  const focusIndex = Math.min(digits.length, 5)
  otpInputRefs.value[focusIndex]?.focus()
}

function setOtpRef(index: number) {
  return (el: any) => {
    otpInputRefs.value[index] = el
  }
}

const otpCode = computed(() => otpDigits.value.join(''))

// ── Fetch email on mount ──
onMounted(async () => {
  if (!resetId || !resetToken) {
    pageError.value = t('forgotPassword.invalidResetLink')
    pageLoading.value = false
    return
  }

  try {
    const res = await $fetch<{ email: string }>('/api/vauth/forgot-password-get-email', {
      method: 'POST',
      body: { id: resetId },
    })
    email.value = res.email

    // Auto-fill PIN if token is 6 characters
    if (resetToken.length === 6) {
      const chars = resetToken.split('')
      for (let i = 0; i < 6; i++) {
        otpDigits.value[i] = chars[i] || ''
      }
      // Focus password field since PIN is filled
      nextTick(() => {
        const pwInput = document.querySelector<HTMLInputElement>('#restore-new-password')
        pwInput?.focus()
      })
    }
    else {
      nextTick(() => {
        otpInputRefs.value[0]?.focus()
      })
    }
  }
  catch {
    pageError.value = t('forgotPassword.expiredResetLink')
  }
  finally {
    pageLoading.value = false
  }
})

// ── Validation ──
function validateReset(): boolean {
  otpError.value = ''
  newPasswordError.value = ''
  confirmPasswordError.value = ''
  formError.value = null
  let valid = true

  if (otpCode.value.length !== 6) {
    otpError.value = t('forgotPassword.otpRequired')
    valid = false
  }
  if (!newPassword.value) {
    newPasswordError.value = t('forgotPassword.newPasswordRequired')
    valid = false
  }
  else if (!allRulesValid.value) {
    newPasswordError.value = t('forgotPassword.passwordNotMeetRules')
    valid = false
  }
  if (!confirmPassword.value) {
    confirmPasswordError.value = t('forgotPassword.confirmPasswordRequired')
    valid = false
  }
  else if (newPassword.value !== confirmPassword.value) {
    confirmPasswordError.value = t('forgotPassword.passwordMismatch')
    valid = false
  }
  return valid
}

// ── Submit ──
async function handleResetPassword() {
  if (!validateReset()) return

  resetLoading.value = true
  formError.value = null
  try {
    const result = await authApi.forgotPasswordRestore({
      email: email.value.trim(),
      pin: otpCode.value.toLowerCase(),
      password: newPassword.value,
    })

    if (result && (result as any).success === false) {
      otpError.value = t('forgotPassword.pinInvalid')
      return
    }

    resetSuccess.value = true
    setTimeout(() => {
      navigateTo('/login')
    }, 3000)
  }
  catch (e: unknown) {
    const err = e as { data?: { message?: string; statusMessage?: string; errors?: any } }
    const data = err.data
    const message = data?.statusMessage || data?.message || ''

    const children = data?.errors?.children
    if (children && typeof children === 'object') {
      let handled = false
      if (Array.isArray(children.pin?.errors) && children.pin.errors.length) {
        otpError.value = children.pin.errors[0]
        handled = true
      }
      if (Array.isArray(children.password?.errors) && children.password.errors.length) {
        newPasswordError.value = children.password.errors[0]
        handled = true
      }
      if (handled) return
    }

    if (message.includes('invalid_pin') || message.includes('invalid_pin_or_email')) {
      otpError.value = t('forgotPassword.pinInvalid')
    }
    else if (message.includes('password_not_strong') || message.includes('password_too_weak')) {
      newPasswordError.value = t('forgotPassword.passwordNotStrongEnough')
    }
    else {
      formError.value = t('forgotPassword.resetError')
    }
  }
  finally {
    resetLoading.value = false
  }
}
</script>

<template>
  <Transition name="fade" mode="out-in">
    <!-- Success Screen -->
    <div
      v-if="resetSuccess"
      key="success"
      class="flex w-full min-h-screen flex-col justify-between bg-cnx-auth-card px-6 py-8 backdrop-blur-[17px] md:min-h-0 md:max-w-[604px] md:justify-start md:gap-[48px] md:rounded-[40px] md:p-[40px] lg:rounded-[48px] lg:p-12"
    >
      <img
        src="~/assets/images/connext-logo.png"
        alt="CONNEXT"
        class="h-6 w-auto self-start md:h-7 lg:h-8"
      />

      <div class="rounded-[32px] bg-cnx-auth-card p-6 backdrop-blur-[17px] md:contents">
        <div class="flex flex-col items-center gap-6 py-4">
          <svg
            class="size-12 text-cnx-teal"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="1.5"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div class="flex flex-col items-center gap-3 text-center text-white md:gap-6">
            <h1 class="text-base font-semibold uppercase leading-6 md:text-2xl md:leading-7">
              {{ t('forgotPassword.successTitle') }}
            </h1>
            <p class="whitespace-pre-line text-sm leading-[20px] text-white/80">
              {{ t('forgotPassword.successMessage') }}
            </p>
          </div>
        </div>
      </div>

      <NuxtLink
        to="/login"
        class="relative flex w-full items-center justify-center overflow-hidden rounded-xl px-6 py-3 text-sm font-semibold text-white transition-all hover:brightness-110 md:rounded-[14px] md:py-3.5 md:text-base"
      >
        <img
          src="~/assets/images/login-btn-bg.png"
          alt=""
          class="pointer-events-none absolute inset-0 h-full w-full rounded-xl object-cover md:rounded-[14px]"
        />
        <span class="relative">{{ t('forgotPassword.backToLogin') }}</span>
      </NuxtLink>
    </div>

    <!-- Loading -->
    <div
      v-else-if="pageLoading"
      key="loading"
      class="flex w-full min-h-screen flex-col items-center justify-center bg-cnx-auth-card px-6 py-8 backdrop-blur-[17px] md:min-h-0 md:max-w-[604px] md:rounded-[40px] md:p-[40px] lg:rounded-[48px] lg:p-12"
    >
      <Loader2 class="size-8 animate-spin text-cnx-teal" />
    </div>

    <!-- Page Error (invalid/expired link) -->
    <div
      v-else-if="pageError"
      key="error"
      class="flex w-full min-h-screen flex-col justify-between bg-cnx-auth-card px-6 py-8 backdrop-blur-[17px] md:min-h-0 md:max-w-[604px] md:justify-start md:gap-[48px] md:rounded-[40px] md:p-[40px] lg:rounded-[48px] lg:p-12"
    >
      <img
        src="~/assets/images/connext-logo.png"
        alt="CONNEXT"
        class="h-6 w-auto self-start md:h-7 lg:h-8"
      />

      <div class="flex flex-col items-center gap-6 py-4 text-center">
        <svg class="size-12 text-cnx-error" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
        </svg>
        <p class="text-sm text-white/80">{{ pageError }}</p>
      </div>

      <NuxtLink
        to="/forgot-password"
        class="relative flex w-full items-center justify-center overflow-hidden rounded-xl px-6 py-3 text-sm font-semibold text-white transition-all hover:brightness-110 md:rounded-[14px] md:py-3.5 md:text-base"
      >
        <img
          src="~/assets/images/login-btn-bg.png"
          alt=""
          class="pointer-events-none absolute inset-0 h-full w-full rounded-xl object-cover md:rounded-[14px]"
        />
        <span class="relative">{{ t('forgotPassword.back') }}</span>
      </NuxtLink>
    </div>

    <!-- Reset Form -->
    <div
      v-else
      key="reset"
      class="flex w-full min-h-screen flex-col justify-between gap-6 px-6 pb-6 pt-8 md:min-h-0 md:max-w-[604px] md:justify-start md:gap-12 md:bg-cnx-auth-card md:backdrop-blur-[17px] md:rounded-[40px] md:p-[40px] lg:rounded-[48px] lg:p-12"
    >
      <!-- Header: Logo + Language -->
      <div class="flex items-center justify-between">
        <img
          src="~/assets/images/connext-logo.png"
          alt="CONNEXT"
          class="h-6 w-auto md:h-7 lg:h-8"
        />
        <AuthLanguageSelector />
      </div>

      <!-- Content -->
      <div
        class="w-full rounded-[32px] border border-white/10 bg-[rgba(0,71,80,0.2)] px-6 py-12 backdrop-blur-[17px] md:border-none md:bg-transparent md:backdrop-blur-none md:rounded-none md:px-0 md:py-0"
      >
        <div class="flex flex-col gap-12">
          <!-- Heading + OTP -->
          <div class="flex flex-col items-center gap-6">
            <h1 class="text-base font-semibold uppercase text-white md:text-2xl">
              {{ t('forgotPassword.resetHeading') }}
            </h1>
            <p class="text-center text-xs leading-[16px] text-white md:text-sm md:leading-[18px]">
              {{ t('forgotPassword.resetDescription', { email }) }}
            </p>

            <!-- OTP Inputs -->
            <div class="flex flex-col gap-1.5">
              <div class="flex gap-2 md:gap-4">
                <input
                  v-for="(_, index) in 6"
                  :key="index"
                  :ref="setOtpRef(index)"
                  v-model="otpDigits[index]"
                  type="text"
                  inputmode="numeric"
                  maxlength="1"
                  autocomplete="one-time-code"
                  class="size-11 md:size-16 rounded-xl md:rounded-[14px] border bg-transparent text-center text-lg md:text-xl font-semibold text-white shadow-[0_1px_2px_rgba(16,24,40,0.05)] outline-none transition-colors focus:border-cnx-primary-light"
                  :class="otpDigits[index] ? 'border-white' : 'border-white/50'"
                  @input="onOtpInput(index, $event)"
                  @keydown="onOtpKeydown(index, $event)"
                  @paste="onOtpPaste"
                />
              </div>
              <p v-if="otpError" class="text-center text-base text-[#ff4e45]">{{ otpError }}</p>
            </div>
          </div>

          <!-- Password Section -->
          <div class="flex flex-col gap-6">
            <div
              v-if="formError"
              class="rounded-xl border border-cnx-error/30 bg-cnx-error/10 px-4 py-3 text-sm text-cnx-error"
            >
              {{ formError }}
            </div>

            <!-- New Password -->
            <div class="flex flex-col gap-1">
              <span class="text-sm text-white">{{ t('forgotPassword.newPassword') }}</span>
              <div
                class="rounded-[12px] p-px transition-colors duration-200"
                :class="newPassword ? 'bg-[#A3E5D9]' : 'bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]'"
              >
                <div class="relative bg-cnx-input-bg rounded-[11px]">
                  <input
                    id="restore-new-password"
                    v-model="newPassword"
                    :type="showNewPassword ? 'text' : 'password'"
                    :placeholder="t('forgotPassword.newPasswordPlaceholder')"
                    class="w-full bg-transparent rounded-[11px] h-[38px] px-4 pr-10 text-white text-sm placeholder:text-white/50 outline-none"
                  />
                  <button
                    type="button"
                    class="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 transition-colors hover:text-white"
                    @click="showNewPassword = !showNewPassword"
                  >
                    <Eye v-if="showNewPassword" class="size-4" />
                    <EyeOff v-else class="size-4" />
                  </button>
                </div>
              </div>
              <span v-if="newPasswordError" class="text-xs text-cnx-error">{{ newPasswordError }}</span>

              <!-- Password Rules -->
              <div class="flex flex-col gap-1 pt-1">
                <div v-for="rule in passwordRules" :key="rule.key" class="flex items-center gap-1">
                  <Check v-if="rule.valid" :size="16" class="text-cnx-teal shrink-0" />
                  <X v-else :size="16" class="text-[#ff4e45] shrink-0" />
                  <span class="text-[10px] leading-[14px]" :class="rule.valid ? 'text-cnx-teal' : 'text-[#ff4e45]'">{{ rule.label }}</span>
                  <div v-if="rule.hasInfo" class="relative group">
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg" class="cursor-pointer">
                      <g clip-path="url(#clip-info-restore)">
                        <path d="M1.5 6C1.5 6.59095 1.6164 7.17611 1.84254 7.72208C2.06869 8.26804 2.40016 8.76412 2.81802 9.18198C3.23588 9.59984 3.73196 9.93131 4.27792 10.1575C4.82389 10.3836 5.40905 10.5 6 10.5C6.59095 10.5 7.17611 10.3836 7.72208 10.1575C8.26804 9.93131 8.76412 9.59984 9.18198 9.18198C9.59984 8.76412 9.93131 8.26804 10.1575 7.72208C10.3836 7.17611 10.5 6.59095 10.5 6C10.5 4.80653 10.0259 3.66193 9.18198 2.81802C8.33807 1.97411 7.19347 1.5 6 1.5C4.80653 1.5 3.66193 1.97411 2.81802 2.81802C1.97411 3.66193 1.5 4.80653 1.5 6Z" stroke="#C7C7C7" stroke-linecap="round" stroke-linejoin="round" />
                        <path d="M6 4.5H6.005" stroke="#C7C7C7" stroke-linecap="round" stroke-linejoin="round" />
                        <path d="M5.5 6H6V8H6.5" stroke="#C7C7C7" stroke-linecap="round" stroke-linejoin="round" />
                      </g>
                      <defs>
                        <clipPath id="clip-info-restore">
                          <rect width="12" height="12" fill="white" />
                        </clipPath>
                      </defs>
                    </svg>
                    <div class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block w-max max-w-[200px] rounded-lg bg-[#0a2e33] border border-white/10 px-3 py-2 text-[10px] leading-[14px] text-white shadow-lg z-10">
                      {{ t('forgotPassword.specialCharsHint') }}
                      <div class="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#0a2e33]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Confirm Password -->
            <div class="flex flex-col gap-1">
              <span class="text-sm text-white">{{ t('forgotPassword.confirmNewPassword') }}</span>
              <div
                class="rounded-[12px] p-px transition-colors duration-200"
                :class="confirmPassword ? 'bg-[#A3E5D9]' : 'bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]'"
              >
                <div class="relative bg-cnx-input-bg rounded-[11px]">
                  <input
                    v-model="confirmPassword"
                    :type="showConfirmPassword ? 'text' : 'password'"
                    :placeholder="t('forgotPassword.confirmPasswordPlaceholder')"
                    class="w-full bg-transparent rounded-[11px] h-[38px] px-4 pr-10 text-white text-sm placeholder:text-white/50 outline-none"
                  />
                  <button
                    type="button"
                    class="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 transition-colors hover:text-white"
                    @click="showConfirmPassword = !showConfirmPassword"
                  >
                    <Eye v-if="showConfirmPassword" class="size-4" />
                    <EyeOff v-else class="size-4" />
                  </button>
                </div>
              </div>
              <span v-if="confirmPasswordError" class="text-xs text-cnx-error">{{ confirmPasswordError }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Buttons -->
      <form class="flex w-full flex-col gap-4 md:flex-row" novalidate @submit.prevent="handleResetPassword">
        <NuxtLink
          to="/login"
          class="order-2 flex h-12 items-center justify-center rounded-[14px] border border-cnx-primary-light px-6 text-base font-semibold text-white transition-colors hover:bg-cnx-primary-light/10 md:order-1 md:flex-1"
        >
          {{ t('forgotPassword.backToLogin') }}
        </NuxtLink>
        <button
          type="submit"
          :disabled="resetLoading"
          class="order-1 relative flex h-12 items-center justify-center overflow-hidden rounded-[14px] px-6 text-base font-semibold text-white transition-all hover:brightness-110 disabled:cursor-not-allowed md:order-2 md:flex-1"
          :class="!allRulesValid || otpCode.length !== 6 || !confirmPassword ? 'opacity-40' : ''"
        >
          <img
            src="~/assets/images/login-btn-bg.png"
            alt=""
            class="pointer-events-none absolute inset-0 h-full w-full rounded-[14px] object-cover"
          />
          <Loader2 v-if="resetLoading" class="relative size-5 animate-spin" />
          <span v-else class="relative">{{ t('forgotPassword.resetButton') }}</span>
        </button>
      </form>
    </div>
  </Transition>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
