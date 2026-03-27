<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next'
import { authApi } from '~/services/api/auth'

definePageMeta({
  layout: 'auth',
})

const { setAuthData, twoFactorToken, twoFactorRememberMe, clearTwoFactorState } = useAuth()
const router = useRouter()
const { t } = useI18n()

const isDev = import.meta.dev
const dev2faCode = isDev ? (useRuntimeConfig().public.dev2faCode as string) : ''

// Guard: redirect to login if no twoFactorToken in state
onMounted(() => {
  if (!twoFactorToken.value) {
    router.replace('/login')
  }
})

// Form state
const code = ref('')
const trustedDevice = ref(false)
const loading = ref(false)
const formError = ref<string | null>(null)
const codeError = ref('')

// Only allow digits, max 6
function onCodeInput(event: Event) {
  const input = event.target as HTMLInputElement
  code.value = input.value.replace(/\D/g, '').slice(0, 6)
}

// Block non-digit keys at keydown level
function onCodeKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    handleVerify()
    return
  }
  const allowed = ['Backspace', 'Delete', 'Tab', 'Escape',
    'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']
  if (allowed.includes(event.key)) return
  if ((event.ctrlKey || event.metaKey) && ['a', 'c', 'v', 'x'].includes(event.key)) return
  if (!/^\d$/.test(event.key)) {
    event.preventDefault()
  }
}

// Handle paste — strip non-digits
function onCodePaste(event: ClipboardEvent) {
  event.preventDefault()
  const pasted = event.clipboardData?.getData('text') || ''
  code.value = pasted.replace(/\D/g, '').slice(0, 6)
}

// Clear errors when user types
watch(code, () => {
  formError.value = null
  codeError.value = ''
})

const canSubmit = computed(() => code.value.length === 6)

function validate(): boolean {
  codeError.value = ''
  if (!code.value.trim()) {
    codeError.value = t('twoFactor.codeRequired')
    return false
  }
  if (code.value.length < 6) {
    codeError.value = t('twoFactor.codeLength')
    return false
  }
  return true
}

function handleCancel() {
  clearTwoFactorState()
  router.push('/login')
}

async function handleVerify() {
  formError.value = null
  if (!validate()) return
  if (!twoFactorToken.value) return

  loading.value = true

  try {
    const response = await authApi.verifyTwoFactor({
      _auth_code: code.value,
      twoFactorToken: twoFactorToken.value,
      ...(trustedDevice.value ? { _trusted: 'on' as const } : {}),
      rememberMe: twoFactorRememberMe.value,
    })

    // Backend may return 200 with error body (no accessToken) for wrong codes
    if (!response.accessToken) {
      codeError.value = t('twoFactor.codeInvalid')
      return
    }

    setAuthData(response, twoFactorRememberMe.value)
    clearTwoFactorState()
    router.push('/account/summary')
  }
  catch (e: unknown) {
    const err = e as { data?: { message?: string }; statusCode?: number; response?: { status?: number } }
    const status = err.statusCode || err.response?.status || 0

    if (status >= 500) {
      formError.value = t('twoFactor.verifyError')
    }
    else {
      codeError.value = t('twoFactor.codeInvalid')
    }
  }
  finally {
    loading.value = false
  }
}

function devSkip2fa() {
  if (!dev2faCode) return
  code.value = dev2faCode
  nextTick(() => handleVerify())
}
</script>

<template>
  <div
    class="flex w-full min-h-screen flex-col gap-6 bg-cnx-auth-card px-6 py-8 backdrop-blur-[17px] md:min-h-0 md:max-w-[604px] md:gap-12 md:rounded-[40px] md:p-[40px] lg:rounded-[48px] lg:p-12"
  >
    <!-- Header: Logo + Language Selector -->
    <div class="flex items-center justify-between">
      <img
        src="~/assets/images/connext-logo.png"
        alt="CONNEXT"
        class="h-6 w-auto md:h-7 lg:h-8"
      />
      <AuthLanguageSelector />
    </div>

    <!-- Content -->
    <div class="flex flex-1 flex-col items-center md:flex-initial md:py-6">
      <div class="flex w-full flex-col items-center gap-6">
        <!-- Heading -->
        <h1 class="text-base font-semibold uppercase text-white md:text-2xl">
          {{ t('twoFactor.heading') }}
        </h1>

        <!-- Subtitle -->
        <p class="text-center text-xs leading-[16px] text-white md:text-sm md:leading-[18px]">
          {{ t('twoFactor.description') }}
        </p>

        <!-- OTP Input with gradient border (p-px trick) -->
        <div class="w-full max-w-[420px] flex flex-col gap-1">
          <GradientInput
            :model-value="code"
            type="text"
            inputmode="numeric"
            maxlength="6"
            autocomplete="one-time-code"
            highlight-when-filled
            :placeholder="t('twoFactor.codePlaceholder')"
            class="h-11 md:h-10 text-lg font-semibold text-center tracking-[0.5em] placeholder:tracking-[0.5em] placeholder:font-normal placeholder:text-sm"
            @keydown="onCodeKeydown"
            @input="onCodeInput"
            @paste="onCodePaste"
          />
          <span v-if="codeError" class="text-xs text-cnx-error">{{ codeError }}</span>
        </div>

        <!-- Trust this device checkbox -->
        <label class="flex items-center gap-2 md:gap-4 cursor-pointer">
          <div
            class="flex size-5 items-center justify-center rounded-[6px] border transition-colors"
            :class="trustedDevice ? 'border-cnx-primary-light bg-cnx-primary-light' : 'border-cnx-primary-light'"
          >
            <svg
              v-if="trustedDevice"
              class="size-3 text-cnx-primary-dark"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="3"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <input v-model="trustedDevice" type="checkbox" class="sr-only" />
          <span class="text-sm text-white">{{ t('twoFactor.trustDevice') }}</span>
        </label>

        <!-- Error message -->
        <div
          v-if="formError"
          class="w-full max-w-[420px] rounded-xl border border-cnx-error/30 bg-cnx-error/10 px-4 py-3 text-sm text-cnx-error"
        >
          {{ formError }}
        </div>
      </div>
    </div>

    <!-- Buttons: Cancel + Verify (side by side) -->
    <div class="flex gap-4">
      <button
        type="button"
        class="flex flex-1 items-center justify-center rounded-xl border border-cnx-primary-light px-6 py-3 text-sm font-semibold leading-none text-white transition-colors hover:bg-cnx-primary-light/10 md:rounded-[14px] md:py-3.5 md:text-base"
        @click="handleCancel"
      >
        {{ t('twoFactor.cancel') }}
      </button>
      <button
        type="button"
        :disabled="loading"
        class="relative flex flex-1 items-center justify-center overflow-hidden rounded-xl px-6 py-3 text-sm font-semibold leading-none text-white transition-all hover:brightness-110 disabled:cursor-not-allowed md:rounded-[14px] md:py-3.5 md:text-base"
        @click="handleVerify"
      >
        <img
          src="~/assets/images/login-btn-bg.png"
          alt=""
          class="pointer-events-none absolute inset-0 h-full w-full rounded-xl object-cover md:rounded-[14px]"
        />
        <Loader2 v-if="loading" class="relative size-5 animate-spin" />
        <span v-else class="relative">{{ t('twoFactor.verify') }}</span>
      </button>
    </div>
  </div>

  <!-- Dev-only skip panel (tree-shaken in production) -->
  <div v-if="isDev" class="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-gray-900/90 p-2 text-xs text-white shadow-lg backdrop-blur">
    <span class="px-1 font-mono text-gray-400">DEV</span>
    <button
      class="rounded px-2.5 py-1.5 font-mono transition-colors"
      :class="dev2faCode ? 'bg-cnx-teal text-gray-900 hover:bg-cnx-teal/80' : 'bg-gray-700 text-gray-400 cursor-not-allowed'"
      :disabled="!dev2faCode"
      @click="devSkip2fa"
    >
      Skip 2FA
    </button>
    <span v-if="!dev2faCode" class="text-gray-500 font-mono">(set NUXT_PUBLIC_DEV_2FA_CODE)</span>
  </div>
</template>
