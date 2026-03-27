<script setup lang="ts">
import { Eye, EyeOff, Loader2, CircleCheck, CircleAlert } from 'lucide-vue-next'

definePageMeta({
  layout: 'auth',
  middleware: 'guest',
})

const { login, loading, error } = useAuth()
const router = useRouter()
const { t } = useI18n()

const REMEMBERED_EMAIL_KEY = 'cnx:rememberedEmail'

onMounted(() => {
  // Clean up old localStorage that stored password (security fix)
  try { localStorage.removeItem('cnx:rememberMe') } catch {}

  // Restore remembered email only (no password)
  try {
    const savedEmail = localStorage.getItem(REMEMBERED_EMAIL_KEY)
    if (savedEmail) {
      email.value = savedEmail
      rememberMe.value = true
    }
  } catch {}
})

function onLanguageChange() {
  emailError.value = ''
  passwordError.value = ''
  formError.value = null
}

// Login success state
const loginSuccess = ref(false)

// Form state
const email = ref('')
const password = ref('')
const rememberMe = ref(false)
const showPassword = ref(false)
const formError = ref<string | null>(null)

// Form validation
const emailError = ref('')
const passwordError = ref('')

// Clear error banner when user types
watch([email, password], () => {
  formError.value = null
})

function validate(): boolean {
  emailError.value = ''
  passwordError.value = ''
  formError.value = null

  if (!email.value.trim()) {
    emailError.value = t('login.emailRequired')
  }
  if (!password.value) {
    passwordError.value = t('login.passwordRequired')
  }

  return !emailError.value && !passwordError.value
}

async function handleLogin() {
  if (!validate()) return

  try {
    await login(email.value.trim(), password.value, rememberMe.value)

    // Save only email for auto-fill (never save password)
    if (rememberMe.value) {
      localStorage.setItem(REMEMBERED_EMAIL_KEY, email.value.trim())
    } else {
      localStorage.removeItem(REMEMBERED_EMAIL_KEY)
    }

    loginSuccess.value = true
    setTimeout(() => {
      router.push('/account/summary')
    }, 2000)
  }
  catch (e: unknown) {
    if ((e as any)?.twoFactorRequired) {
      router.push('/2fa')
      return
    }

    const status = (e as { statusCode?: number })?.statusCode
      || (e as { response?: { status?: number } })?.response?.status
      || 0

    if (status >= 500) {
      formError.value = t('login.serverError')
    } else {
      formError.value = t('login.badCredentials')
    }
  }
}
</script>

<template>
  <!-- Logging In Success Screen -->
  <Transition name="fade" mode="out-in">
    <div
      v-if="loginSuccess"
      class="flex w-full min-h-screen flex-col bg-cnx-auth-card px-6 py-8 backdrop-blur-[17px] md:min-h-0 md:max-w-[604px] md:rounded-[40px] md:p-[40px] lg:rounded-[48px] lg:p-12"
    >
      <!-- Header (logo + heading on mobile) -->
      <div>
        <img
          src="~/assets/images/connext-logo.png"
          alt="CONNEXT"
          class="h-6 w-auto md:h-7 lg:h-8"
        />
        <h1 class="mt-4 text-base font-semibold text-white md:hidden">
          {{ t('login.heading') }}
        </h1>
      </div>

      <!-- Success content (inner glass card on mobile, transparent on md+) -->
      <div class="flex flex-1 items-center justify-center md:flex-initial">
        <div class="w-full rounded-[32px] bg-cnx-auth-card p-6 backdrop-blur-[17px] md:contents">
          <div class="flex flex-col items-center gap-6 pb-6 md:pb-12 md:pt-12">
            <CircleCheck class="size-12 text-cnx-teal" :stroke-width="1.5" />

            <div class="flex flex-col items-center gap-4 text-center text-white md:gap-6">
              <h1 class="text-base font-semibold leading-6 md:text-2xl md:leading-7">
                {{ t('login.loggingIn') }}
              </h1>
              <p class="text-sm leading-[18px]">
                {{ t('login.loggingInMessage') }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Login Form -->
    <div
      v-else
      class="flex w-full min-h-screen flex-col bg-cnx-auth-card px-6 py-8 backdrop-blur-[17px] md:block md:min-h-0 md:max-w-[604px] md:rounded-[40px] md:p-[40px] lg:rounded-[48px] lg:p-12"
    >
      <!-- Header: Logo + Language Selector -->
      <div class="mb-4 flex items-center justify-between">
        <img
          src="~/assets/images/connext-logo.png"
          alt="CONNEXT"
          class="h-6 w-auto md:h-7 lg:h-8"
        />
        <AuthLanguageSelector @change="onLanguageChange" />
      </div>

      <!-- Heading -->
      <h1 class="mb-6 text-base font-semibold text-white md:text-2xl">
        {{ t('login.heading') }}
      </h1>

      <!-- Form -->
      <form class="flex flex-1 flex-col gap-6 md:flex-initial" novalidate @submit.prevent="handleLogin">
        <!-- Email -->
        <div class="flex flex-col gap-1">
          <label class="text-sm text-white">{{ t('login.email') }}</label>
          <input
            v-model="email"
            type="email"
            name="email"
            autocomplete="username"
            :placeholder="t('login.emailPlaceholder')"
            class="h-11 md:h-10 rounded-xl border bg-cnx-dark px-4 text-sm text-white placeholder:text-white/50 outline-none transition-colors focus:border-cnx-primary-light"
            :class="formError ? 'border-cnx-error' : 'border-cnx-auth-input-border'"
          />
          <span v-if="emailError" class="text-xs text-cnx-error">{{ emailError }}</span>
        </div>

        <!-- Password -->
        <div class="flex flex-col gap-2">
          <label class="text-sm text-white">{{ t('login.password') }}</label>
          <div class="relative">
            <input
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              name="password"
              autocomplete="current-password"
              :placeholder="t('login.passwordPlaceholder')"
              class="h-11 md:h-10 w-full rounded-xl border bg-cnx-dark px-4 pr-10 text-sm text-white placeholder:text-white/50 outline-none transition-colors focus:border-cnx-primary-light"
              :class="formError ? 'border-cnx-error' : 'border-cnx-auth-input-border'"
            />
            <button
              type="button"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition-colors"
              @click="showPassword = !showPassword"
            >
               <Eye v-if="showPassword" :size="16" />
               <EyeOff v-else :size="16" />
            </button>
          </div>
          <span v-if="passwordError" class="text-xs text-cnx-error">{{ passwordError }}</span>
        </div>

        <!-- Error message -->
        <div
          v-if="formError"
          class="flex items-center gap-2 rounded-xl bg-cnx-error/10 border border-cnx-error/30 px-4 py-3 text-sm text-cnx-error"
        >
          <CircleAlert class="size-4 shrink-0" />
          {{ formError }}
        </div>

        <!-- Remember me / Forget Password -->
        <div class="flex items-center justify-between">
          <label class="flex items-center gap-2 md:gap-4 cursor-pointer">
            <div
              class="flex size-5 items-center justify-center rounded-[6px] border transition-colors"
              :class="rememberMe ? 'border-cnx-primary-light bg-cnx-primary-light' : 'border-cnx-primary-light'"
            >
              <svg
                v-if="rememberMe"
                class="size-3 text-cnx-primary-dark"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="3"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <input v-model="rememberMe" type="checkbox" class="sr-only" />
            <span class="text-sm text-white">{{ t('login.rememberMe') }}</span>
          </label>

          <NuxtLink to="/forgot-password" class="text-sm font-semibold text-cnx-primary-light underline hover:text-cnx-primary-light/80 transition-colors">
            {{ t('login.forgotPassword') }}
          </NuxtLink>
        </div>

        <!-- Spacer to push button to bottom on mobile -->
        <div class="flex-1 md:hidden" />

        <!-- Login Button -->
        <button
          type="submit"
          :disabled="loading"
          class="relative flex w-full items-center justify-center overflow-hidden rounded-xl py-3 text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-70 disabled:cursor-not-allowed md:rounded-[14px] md:py-3.5 md:text-base"
        >
          <img
            src="~/assets/images/login-btn-bg.png"
            alt=""
            class="absolute inset-0 h-full w-full object-cover pointer-events-none"
          />
          <Loader2 v-if="loading" class="relative size-5 animate-spin" />
          <span v-else class="relative">{{ t('login.submit') }}</span>
        </button>
      </form>

      <!-- Register Link -->
      <div class="mt-6 flex items-center justify-center gap-1 md:justify-start">
        <span class="text-sm text-white">{{ t('login.noAccount') }}</span>
        <NuxtLink to="/register" class="text-sm font-semibold text-cnx-primary-light underline hover:text-cnx-primary-light/80 transition-colors">
          {{ t('login.register') }}
        </NuxtLink>
      </div>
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
