<script setup lang="ts">
import { ShieldCheck, Lock, X, Copy, Check, Bell } from 'lucide-vue-next'
import { profileApi } from '~/services/api/profile'

const { t } = useI18n()
const { user, fetchProfileExtended, toggleSmsNotification } = useProfile()
const { accessToken } = useAuth()

// SMS Notifications feature flag
const config = useRuntimeConfig()
const showSmsCard = computed(() => String(config.public.featureSmsNotifications) === 'true')
const smsEnabled = computed(() => user.value?.smsNotificationEnabled ?? false)
const smsToggling = ref(false)

async function handleSmsToggle() {
  smsToggling.value = true
  await toggleSmsNotification(!smsEnabled.value)
  smsToggling.value = false
}

// State
const showEnableModal = ref(false)
const qrCodeUrl = ref('')
const secret = ref('')
const code = ref('')
const loading = ref(false)
const error = ref<string | null>(null)
const copied = ref(false)
const codeRefs = ref<any[]>([])
const codeBoxes = ref(['', '', '', '', '', ''])
const enableSuccess = ref(false)
const showSuccessPopup = ref(false)

// Computed
const is2FAEnabled = computed(() => user.value?.twoFactorAuthEnabled ?? false)
const isCodeComplete = computed(() => codeBoxes.value.every(d => d !== ''))

// Actions
const openEnableModal = async () => {
  error.value = null
  loading.value = true
  showEnableModal.value = true

  try {
    const response = await $fetch<{ url: string; manualCode: string }>('/client-api/profile/two-factor/qr-code', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken.value}` },
    })
    qrCodeUrl.value = response.url
    secret.value = response.manualCode
  }
  catch (e: any) {
    console.error('2FA QR error:', e)
    error.value = t('common.genericError')
  }
  finally {
    loading.value = false
  }
}

const closeModal = () => {
  showEnableModal.value = false
  qrCodeUrl.value = ''
  secret.value = ''
  code.value = ''
  codeBoxes.value = ['', '', '', '', '', '']
  error.value = null
  enableSuccess.value = false
}

const copySecret = async () => {
  try {
    await navigator.clipboard.writeText(secret.value)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  }
  catch {
    // fallback
  }
}

// OTP input handlers
const onCodeInput = (index: number, event: Event) => {
  const input = event.target as HTMLInputElement
  const val = input.value.replace(/\D/g, '')
  codeBoxes.value[index] = val.charAt(0) || ''
  input.value = codeBoxes.value[index]

  if (val && index < 5) {
    codeRefs.value[index + 1]?.focus()
  }
}

const onCodeKeydown = (index: number, event: KeyboardEvent) => {
  if (event.key === 'Backspace' && !codeBoxes.value[index] && index > 0) {
    codeRefs.value[index - 1]?.focus()
  }
}

const onCodePaste = (event: ClipboardEvent) => {
  event.preventDefault()
  const text = event.clipboardData?.getData('text')?.replace(/\D/g, '').slice(0, 6) || ''
  for (let i = 0; i < 6; i++) {
    codeBoxes.value[i] = text.charAt(i) || ''
  }
  const focusIndex = Math.min(text.length, 5)
  codeRefs.value[focusIndex]?.focus()
}

const submitCode = async () => {
  if (!isCodeComplete.value) return
  const fullCode = codeBoxes.value.join('')
  error.value = null
  loading.value = true

  try {
    await $fetch('/client-api/profile/two-factor/enable', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${accessToken.value}` },
      body: { code: fullCode },
    })
    if (user.value) {
      user.value.twoFactorAuthEnabled = true
    }
    closeModal()
    showSuccessPopup.value = true
  }
  catch {
    error.value = t('common.genericError')
  }
  finally {
    loading.value = false
  }
}

// Clear trusted devices
const clearingDevices = ref(false)
const clearDevicesSuccess = ref(false)

const clearTrustedDevices = async () => {
  clearingDevices.value = true
  clearDevicesSuccess.value = false
  try {
    await $fetch('/client-api/profile/two-factor/clear-trusted', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${accessToken.value}` },
    })
    // Also clear the local trusted device cookie
    const trustedCookie = useCookie('cnx:trustedDevice')
    trustedCookie.value = null
    clearDevicesSuccess.value = true
    setTimeout(() => { clearDevicesSuccess.value = false }, 3000)
  }
  catch (e: any) {
    console.error('Clear trusted devices error:', e)
  }
  finally {
    clearingDevices.value = false
  }
}

// Disable modal state
const showDisableModal = ref(false)
const disableCodeBoxes = ref(['', '', '', ''])
const disableCodeRefs = ref<any[]>([])
const disableLoading = ref(false)
const disableError = ref<string | null>(null)
const disableSuccess = ref(false)
const disablePinSending = ref(false)
const disablePinSent = ref(false)

const isDisableCodeComplete = computed(() => disableCodeBoxes.value.every(d => d !== ''))

const openDisableModal = async () => {
  disableError.value = null
  disableSuccess.value = false
  disablePinSent.value = false
  disableCodeBoxes.value = ['', '', '', '']
  showDisableModal.value = true

  // Send PIN to email
  disablePinSending.value = true
  try {
    await $fetch('/client-api/pin/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken.value}`,
        'Content-Type': 'application/json',
      },
      body: { action: 'disable_2fa', method: 'email' },
    })
    disablePinSent.value = true
  }
  catch {
    disableError.value = t('common.genericError')
  }
  finally {
    disablePinSending.value = false
  }
}

const closeDisableModal = () => {
  showDisableModal.value = false
  disableCodeBoxes.value = ['', '', '', '']
  disableError.value = null
  disableSuccess.value = false
  disablePinSent.value = false
}

const onDisableCodeInput = (index: number, event: Event) => {
  const input = event.target as HTMLInputElement
  const val = input.value.replace(/[^a-zA-Z0-9]/g, '')
  disableCodeBoxes.value[index] = val.charAt(0) || ''
  input.value = disableCodeBoxes.value[index]
  if (val && index < 3) disableCodeRefs.value[index + 1]?.focus()
}

const onDisableCodeKeydown = (index: number, event: KeyboardEvent) => {
  if (event.key === 'Backspace' && !disableCodeBoxes.value[index] && index > 0) {
    disableCodeRefs.value[index - 1]?.focus()
  }
}

const onDisableCodePaste = (event: ClipboardEvent) => {
  event.preventDefault()
  const text = event.clipboardData?.getData('text')?.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4) || ''
  for (let i = 0; i < 4; i++) disableCodeBoxes.value[i] = text.charAt(i) || ''
  const focusIndex = Math.min(text.length, 3)
  disableCodeRefs.value[focusIndex]?.focus()
}

const submitDisableCode = async () => {
  if (!isDisableCodeComplete.value) return
  const fullCode = disableCodeBoxes.value.join('')
  disableError.value = null
  disableLoading.value = true

  try {
    await $fetch('/client-api/profile/two-factor', {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${accessToken.value}`,
        'Content-Type': 'application/json',
      },
      body: { pin: fullCode, method: 'email' },
    })
    await fetchProfileExtended().catch(() => {})
    disableSuccess.value = true
  }
  catch {
    disableError.value = t('common.genericError')
  }
  finally {
    disableLoading.value = false
  }
}

// Lock body scroll when modal open
watch([showEnableModal, showDisableModal, showSuccessPopup], ([enableOpen, disableOpen, successOpen]) => {
  document.body.style.overflow = (enableOpen || disableOpen || successOpen) ? 'hidden' : ''
})

onUnmounted(() => {
  document.body.style.overflow = ''
})

</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- Title -->
    <h2 class="text-lg font-bold uppercase tracking-wide text-white">
      {{ t('twoFactor.securityTitle') }}
    </h2>

    <!-- SMS Notifications Card -->
    <div v-if="showSmsCard" class="rounded-2xl border border-white/10 bg-[#0D2B31] p-6">
      <div class="flex flex-col items-center text-center gap-4 md:flex-row md:items-center md:justify-between md:text-left md:gap-0">
        <div class="flex flex-col items-center gap-3 md:flex-row md:items-center md:gap-4">
          <div class="flex size-12 items-center justify-center rounded-full border border-white/10 bg-white/5">
            <Bell class="size-6" :class="smsEnabled ? 'text-cnx-success' : 'text-cnx-teal'" />
          </div>
          <div class="flex flex-col gap-1">
            <span class="text-sm font-semibold text-white">
              {{ smsEnabled ? t('twoFactor.smsEnabled') : t('twoFactor.smsNotEnabled') }}
            </span>
            <span class="text-xs text-cnx-gray-light">{{ t('twoFactor.smsDescription') }}</span>
          </div>
        </div>

        <button
          class="flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#1a4a4e] to-[#0f3538] px-6 py-2 text-sm font-semibold text-white transition-all hover:brightness-110"
          :disabled="smsToggling"
          @click="handleSmsToggle"
        >
          <Bell class="size-3.5" />
          {{ smsToggling ? '...' : smsEnabled ? t('twoFactor.smsDisable') : t('twoFactor.smsEnable') }}
        </button>
      </div>
    </div>

    <!-- 2FA Status Card -->
    <div class="rounded-2xl border border-white/10 bg-[#0D2B31] p-6">
      <div class="flex flex-col items-center text-center gap-4 md:flex-row md:items-center md:justify-between md:text-left md:gap-0">
        <div class="flex flex-col items-center gap-3 md:flex-row md:items-center md:gap-4">
          <div class="flex size-12 items-center justify-center rounded-full border border-white/10 bg-white/5">
            <ShieldCheck class="size-6" :class="is2FAEnabled ? 'text-cnx-success' : 'text-cnx-teal'" />
          </div>
          <div class="flex flex-col gap-1">
            <span class="text-sm font-semibold text-white">
              {{ is2FAEnabled ? t('twoFactor.enabled') : t('twoFactor.disabled') }}
            </span>
            <span class="text-xs text-cnx-gray-light">{{ t('twoFactor.viaGoogleAuth') }}</span>
          </div>
        </div>

        <!-- Enable Button -->
        <button
          v-if="!is2FAEnabled"
          class="flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#1a4a4e] to-[#0f3538] px-6 py-2 text-sm font-semibold text-white transition-all hover:brightness-110"
          @click="openEnableModal"
        >
          <Lock class="size-3.5" />
          {{ t('twoFactor.enableButton') }}
        </button>

        <!-- Disable + Clear Trusted Devices (when enabled) -->
        <div v-else class="flex flex-col items-center gap-3 md:flex-row">
          <button
            class="flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#1a4a4e] to-[#0f3538] px-5 py-2 text-sm font-semibold text-white transition-all hover:brightness-110 order-1 md:order-2"
            @click="openDisableModal"
          >
            <Lock class="size-3.5" />
            {{ t('twoFactor.disableButton') }}
          </button>
          <button
            class="rounded-full bg-gradient-to-r from-cnx-teal/30 to-cnx-teal/10 p-px transition-all hover:from-cnx-teal/50 hover:to-cnx-teal/20 disabled:opacity-40 order-2 md:order-1"
            :disabled="clearingDevices"
            @click="clearTrustedDevices"
          >
            <span class="flex items-center gap-1.5 rounded-full bg-[#0D2B31] px-5 py-2 text-sm font-semibold text-white">
              {{ clearDevicesSuccess ? t('twoFactor.cleared') : clearingDevices ? t('twoFactor.clearing') : t('twoFactor.clearTrustedDevices') }}
            </span>
          </button>
        </div>

        <!-- "What is 2FA?" link -->
        <a href="#" class="text-xs text-cnx-teal hover:text-cnx-primary-light transition-colors md:hidden">
          {{ t('twoFactor.whatIs2fa') }}
        </a>
      </div>
      <!-- "What is 2FA?" link — desktop (inside text group) -->
      <a href="#" class="hidden md:inline-block mt-1 ml-16 text-xs text-cnx-teal hover:text-cnx-primary-light transition-colors">
        {{ t('twoFactor.whatIs2fa') }}
      </a>
    </div>

    <!-- Google Authenticator Download -->
    <div class="flex flex-col items-center gap-3">
      <span class="text-xs font-semibold uppercase tracking-wider text-cnx-gray-light">{{ t('twoFactor.googleAuthenticator') }}</span>
      <div class="flex gap-3">
        <!-- Google Play -->
        <a
          href="https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2"
          target="_blank"
          rel="noopener noreferrer"
          class="flex items-center gap-2 rounded-xl bg-black px-4 py-2.5 transition-all hover:brightness-125"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2.114 1.107C1.775 1.466 1.578 2.02 1.578 2.74v14.52c0 .72.197 1.274.546 1.633l.086.082 8.134-8.133v-.192L2.2 1.025l-.086.082z" fill="url(#gp2fa1)"/>
            <path d="M13.06 13.555l-2.716-2.716v-.192l2.717-2.717.061.035 3.218 1.829c.919.522.919 1.376 0 1.899l-3.218 1.827-.062.035z" fill="url(#gp2fa2)"/>
            <path d="M13.122 13.52L10.344 10.74 2.114 18.97c.302.32.802.36 1.365.04l9.643-5.49" fill="url(#gp2fa3)"/>
            <path d="M13.122 6.48L3.479.989C2.916.67 2.416.71 2.114 1.03l8.23 8.23 2.778-2.779z" fill="url(#gp2fa4)"/>
            <defs>
              <linearGradient id="gp2fa1" x1="10.107" y1="2.156" x2="-1.974" y2="10" gradientUnits="userSpaceOnUse">
                <stop stop-color="#00A0FF"/><stop offset="1" stop-color="#00A0FF" stop-opacity="0"/>
              </linearGradient>
              <linearGradient id="gp2fa2" x1="17.254" y1="10" x2="1.273" y2="10" gradientUnits="userSpaceOnUse">
                <stop stop-color="#FFD000"/><stop offset="1" stop-color="#FF9B00"/>
              </linearGradient>
              <linearGradient id="gp2fa3" x1="11.872" y1="11.964" x2="-3.553" y2="24.406" gradientUnits="userSpaceOnUse">
                <stop stop-color="#FF3A44"/><stop offset="1" stop-color="#C31162"/>
              </linearGradient>
              <linearGradient id="gp2fa4" x1="-0.282" y1="-2.189" x2="6.95" y2="4.53" gradientUnits="userSpaceOnUse">
                <stop stop-color="#32A071"/><stop offset="1" stop-color="#2DA771" stop-opacity="0"/>
              </linearGradient>
            </defs>
          </svg>
          <div class="text-left">
            <div class="text-[9px] leading-tight text-white/70">{{ t('twoFactor.getItOn') }}</div>
            <div class="text-sm font-semibold leading-tight text-white">{{ t('twoFactor.googlePlay') }}</div>
          </div>
        </a>

        <!-- App Store -->
        <a
          href="https://apps.apple.com/app/google-authenticator/id388497605"
          target="_blank"
          rel="noopener noreferrer"
          class="flex items-center gap-2 rounded-xl bg-black px-4 py-2.5 transition-all hover:brightness-125"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M14.677 10.557c-.022-2.37 1.938-3.516 2.026-3.572-1.105-1.616-2.824-1.837-3.43-1.858-1.454-.148-2.847.857-3.585.857-.738 0-1.872-.836-3.078-.814-1.58.023-3.034.924-3.845 2.34-1.641 2.847-.419 7.07 1.178 9.381.784 1.13 1.718 2.396 2.94 2.35 1.183-.047 1.627-.762 3.054-.762 1.427 0 1.827.762 3.078.738 1.272-.023 2.074-1.152 2.849-2.289.9-1.31 1.27-2.58 1.292-2.647-.028-.013-2.474-.95-2.479-3.724zM12.33 3.48c.65-.787 1.087-1.878.968-2.969-.937.038-2.069.624-2.74 1.41-.602.695-1.128 1.808-.986 2.875 1.044.08 2.109-.53 2.758-1.316z" fill="white"/>
          </svg>
          <div class="text-left">
            <div class="text-[9px] leading-tight text-white/70">{{ t('twoFactor.downloadOnThe') }}</div>
            <div class="text-sm font-semibold leading-tight text-white">{{ t('twoFactor.appStore') }}</div>
          </div>
        </a>
      </div>
    </div>
  </div>

  <!-- Enable 2FA Modal -->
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
        v-if="showEnableModal"
        class="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(29,29,31,0.4)] backdrop-blur-[2.5px]"
        @click.self="closeModal"
      >
        <div
          class="relative w-full max-h-[90vh] overflow-y-auto mx-0 md:mx-4 max-w-full md:max-w-[480px] rounded-2xl bg-gradient-to-br from-[#0d2a2e] to-[#071a1e] p-5 md:p-6"
          @click.stop
        >
          <!-- Header -->
          <div class="flex items-center justify-between mb-5 md:mb-6">
            <h3 class="text-sm md:text-base font-semibold uppercase tracking-wide text-cnx-primary-light">
              {{ t('twoFactor.heading') }}
            </h3>
            <button class="text-cnx-gray-light hover:text-white/70 transition-colors" @click="closeModal">
              <X class="size-5" />
            </button>
          </div>

          <!-- Loading -->
          <div v-if="loading && !qrCodeUrl" class="flex items-center justify-center py-12">
            <span class="text-sm text-cnx-gray-light">{{ t('common.loading') }}</span>
          </div>

          <!-- Content -->
          <template v-else>
            <!-- Description -->
            <p class="text-center text-xs md:text-sm text-cnx-gray-light mb-5 md:mb-6">
              {{ t('twoFactor.scanQrDescription') }}
            </p>

            <!-- QR Code -->
            <div class="flex justify-center mb-5 md:mb-6">
              <div class="rounded-xl bg-white p-2 md:p-3">
                <img
                  v-if="qrCodeUrl"
                  :src="qrCodeUrl"
                  alt="2FA QR Code"
                  class="size-[130px] md:size-40"
                >
                <div v-else class="size-[130px] md:size-40 bg-gray-200 animate-pulse rounded" />
              </div>
            </div>

            <!-- Secret Key -->
            <div class="mb-5 md:mb-6 rounded-[12px] p-px bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]">
              <div class="flex items-center justify-between rounded-[11px] bg-cnx-input-bg px-3 md:px-4 py-3">
                <span class="text-[10px] md:text-xs font-medium text-white/80 break-all mr-2 md:mr-3">{{ secret }}</span>
                <button
                  class="shrink-0 flex items-center gap-1 text-xs font-medium text-cnx-teal hover:text-cnx-primary-light transition-colors"
                  @click="copySecret"
                >
                  <Check v-if="copied" class="size-4" />
                  <Copy v-else class="size-4" />
                  {{ copied ? t('twoFactor.copied') : t('twoFactor.copy') }}
                </button>
              </div>
            </div>

            <!-- Enter Code -->
            <div class="flex flex-col items-center gap-3 md:gap-4">
              <span class="text-sm text-cnx-gray-light">{{ t('twoFactor.enterCode') }}</span>
              <div class="flex gap-2 md:gap-3">
                <input
                  v-for="(_, i) in 6"
                  :key="i"
                  :ref="(el: any) => { if (el) codeRefs[i] = el as HTMLInputElement }"
                  type="text"
                  inputmode="numeric"
                  maxlength="1"
                  :value="codeBoxes[i]"
                  class="size-11 md:size-12 rounded-xl border border-white/20 bg-transparent text-center text-lg font-semibold text-white outline-none transition-colors focus:border-cnx-teal"
                  :class="codeBoxes[i] ? 'border-white/40' : 'border-white/20'"
                  @input="onCodeInput(i, $event)"
                  @keydown="onCodeKeydown(i, $event)"
                  @paste="onCodePaste"
                >
              </div>
            </div>

            <!-- Error -->
            <div v-if="error" class="mt-4 rounded-xl border border-cnx-error/30 bg-cnx-error/10 px-4 py-3 text-sm text-cnx-error">
              {{ error }}
            </div>

            <!-- Submit -->
            <button
              class="mt-5 md:mt-6 w-full rounded-full bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end py-3 text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100"
              :disabled="!isCodeComplete || loading"
              @click="submitCode"
            >
              {{ loading ? t('twoFactor.verifying') : t('twoFactor.confirm') }}
            </button>
          </template>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- Success Popup -->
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
        v-if="showSuccessPopup"
        class="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(29,29,31,0.4)] backdrop-blur-[2.5px]"
        @click.self="showSuccessPopup = false"
      >
        <div class="mx-4 w-full max-w-[420px] rounded-2xl bg-gradient-to-br from-[#0d2a2e] to-[#071a1e] py-8 md:py-12 px-6 flex flex-col items-center gap-4">
          <Lock class="size-10 text-cnx-teal" />
          <h3 class="text-xl font-bold text-white text-center leading-snug">
            {{ t('twoFactor.enabledTitle') }}
          </h3>
          <span class="text-sm text-cnx-gray-light">{{ t('twoFactor.viaGoogleAuth') }}</span>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- Disable 2FA Modal -->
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
        v-if="showDisableModal"
        class="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(29,29,31,0.4)] backdrop-blur-[2.5px]"
        @click.self="closeDisableModal"
      >
        <div
          class="relative w-full max-h-[90vh] overflow-y-auto mx-0 md:mx-4 max-w-full md:max-w-[480px] rounded-2xl bg-gradient-to-br from-[#0d2a2e] to-[#071a1e] p-5 md:p-6"
          @click.stop
        >
          <!-- Header -->
          <div class="flex items-center justify-between mb-5 md:mb-6">
            <h3 class="text-sm md:text-base font-semibold uppercase tracking-wide text-cnx-primary-light">
              {{ t('twoFactor.disableHeading') }}
            </h3>
            <button class="text-cnx-gray-light hover:text-white/70 transition-colors" @click="closeDisableModal">
              <X class="size-5" />
            </button>
          </div>

          <!-- Success State -->
          <div v-if="disableSuccess" class="flex flex-col items-center gap-4 py-6 md:py-8">
            <div class="flex size-16 items-center justify-center rounded-full border-2 border-cnx-warning">
              <ShieldCheck class="size-8 text-cnx-warning" />
            </div>
            <h4 class="text-lg font-bold uppercase tracking-wide text-white">{{ t('twoFactor.disabledTitle') }}</h4>
            <p class="text-sm text-cnx-gray-light text-center">
              {{ t('twoFactor.disabledMessage') }}
            </p>
            <button
              class="mt-2 w-full rounded-full bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end py-3 text-sm font-semibold text-white transition-all hover:brightness-110"
              @click="closeDisableModal"
            >
              {{ t('twoFactor.done') }}
            </button>
          </div>

          <!-- Sending PIN -->
          <template v-else-if="disablePinSending">
            <div class="flex flex-col items-center gap-4 py-6">
              <div class="size-8 animate-spin rounded-full border-2 border-cnx-teal border-t-transparent" />
              <p class="text-sm text-cnx-gray-light">{{ t('twoFactor.sendingPin') }}</p>
            </div>
          </template>

          <!-- Content -->
          <template v-else>
            <p class="text-center text-xs md:text-sm text-cnx-gray-light mb-5 md:mb-6">
              {{ t('twoFactor.disableDescription') }}
            </p>

            <!-- Enter PIN Code -->
            <div class="flex flex-col items-center gap-3 md:gap-4">
              <span class="text-sm text-cnx-gray-light">{{ t('twoFactor.enterPin') }}</span>
              <div class="flex gap-2 md:gap-3">
                <input
                  v-for="(_, i) in 4"
                  :key="i"
                  :ref="(el: any) => { if (el) disableCodeRefs[i] = el as HTMLInputElement }"
                  type="text"
                  maxlength="1"
                  :value="disableCodeBoxes[i]"
                  class="size-11 md:size-12 rounded-xl border border-white/20 bg-transparent text-center text-lg font-semibold text-white outline-none transition-colors focus:border-cnx-teal"
                  :class="disableCodeBoxes[i] ? 'border-white/40' : 'border-white/20'"
                  @input="onDisableCodeInput(i, $event)"
                  @keydown="onDisableCodeKeydown(i, $event)"
                  @paste="onDisableCodePaste"
                >
              </div>
            </div>

            <!-- Error -->
            <div v-if="disableError" class="mt-4 rounded-xl border border-cnx-error/30 bg-cnx-error/10 px-4 py-3 text-sm text-cnx-error">
              {{ disableError }}
            </div>

            <!-- Submit -->
            <button
              class="mt-5 md:mt-6 w-full rounded-full bg-cnx-error py-3 text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100"
              :disabled="!isDisableCodeComplete || disableLoading"
              @click="submitDisableCode"
            >
              {{ disableLoading ? t('twoFactor.verifying') : t('twoFactor.disable2fa') }}
            </button>
          </template>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
