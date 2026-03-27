<script setup lang="ts">
import connextLogoWhite from '~/assets/images/connext-logo-white.png'

const emit = defineEmits<{
  back: []
  confirm: []
}>()

const { t } = useI18n()
const { registrationToken, sendPin, confirmPin, loading, error: registrationError } = useRegistration()

// PIN input
const pinDigits = ref(['', '', '', ''])
const pinRefs = ref<HTMLInputElement[]>([])

const pinError = ref('')
const networkError = ref('')
const pinFilled = computed(() => pinDigits.value.every(d => d !== ''))

function handlePinInput(index: number, event: Event) {
  const input = event.target as HTMLInputElement
  const value = input.value.replace(/[^a-zA-Z0-9]/g, '')
  pinDigits.value[index] = value.slice(-1)
  pinError.value = ''

  if (value && index < 3) {
    pinRefs.value[index + 1]?.focus()
  }
}

function handlePinKeydown(index: number, event: KeyboardEvent) {
  if (event.key === 'Backspace' && !pinDigits.value[index] && index > 0) {
    pinRefs.value[index - 1]?.focus()
  }
}

function handlePaste(event: ClipboardEvent) {
  event.preventDefault()
  const paste = event.clipboardData?.getData('text')?.replace(/[^a-zA-Z0-9]/g, '') ?? ''
  for (let i = 0; i < 4; i++) {
    pinDigits.value[i] = paste[i] || ''
  }
  const focusIndex = Math.min(paste.length, 3)
  pinRefs.value[focusIndex]?.focus()
}

// Resend countdown
const resendTimer = ref(40)
const canResend = computed(() => resendTimer.value <= 0)
let timerInterval: ReturnType<typeof setInterval> | null = null

function startResendTimer() {
  resendTimer.value = 40
  if (timerInterval) clearInterval(timerInterval)
  timerInterval = setInterval(() => {
    resendTimer.value--
    if (resendTimer.value <= 0 && timerInterval) {
      clearInterval(timerInterval)
    }
  }, 1000)
}

async function handleResend() {
  if (!canResend.value) return
  networkError.value = ''
  try {
    await sendPin()
    pinDigits.value = ['', '', '', '']
    pinError.value = ''
    pinRefs.value[0]?.focus()
    startResendTimer()
  } catch {
    networkError.value = t('register.resendPinError')
  }
}

onMounted(() => {
  if (!registrationToken.value) {
    navigateTo('/register')
    return
  }
  startResendTimer()
})

onUnmounted(() => {
  if (timerInterval) clearInterval(timerInterval)
})

async function handleConfirm() {
  if (!pinFilled.value) return

  pinError.value = ''
  networkError.value = ''

  const pin = pinDigits.value.join('')

  try {
    const response = await confirmPin(pin) as any
    // Success: { result: true, ... }
    if (response.result) {
      emit('confirm')
      return
    }
    // API returned 200 with field-level errors: { pin: { errors: [...] } }
    let errorMsg = response.message
    if (!errorMsg && response.pin?.errors?.length) {
      errorMsg = response.pin.errors[0]
    }
    pinError.value = errorMsg || t('register.invalidPin')
  } catch {
    pinError.value = t('register.invalidPin')
  }
}
</script>

<template>
  <div>
    <!-- Header: Logo + Language -->
    <div class="flex items-center justify-between mb-4 sm:mb-12">
      <img :src="connextLogoWhite" alt="Connext" class="h-8 w-auto" />
      <AuthLanguageSelector />
    </div>

    <!-- Heading -->
    <h1 class="font-semibold text-base sm:text-2xl text-white mb-6 leading-6 sm:leading-7 block sm:hidden">{{ t('register.heading') }}</h1>

    <!-- Network Error -->
    <div v-if="networkError" class="mb-4 p-3 rounded-lg bg-red-500/20 border border-red-500/40 text-red-200 text-sm">
      {{ networkError }}
    </div>

    <!-- Content -->
    <div class="flex flex-col items-center gap-6 rounded-[32px] backdrop-blur-[17px] bg-[rgba(0,71,80,0.2)] p-6 sm:backdrop-blur-none sm:bg-transparent sm:p-0 sm:rounded-none">
      <h1 class="font-semibold text-base sm:text-2xl text-white leading-6 sm:leading-7">{{ t('register.confirmation') }}</h1>

      <p class="text-sm text-white text-center leading-[18px]">
        {{ t('register.pinDescription') }}
      </p>

      <p class="text-sm text-white font-medium leading-[18px]">{{ t('register.enterPin') }}</p>

      <!-- PIN Inputs -->
      <div class="flex flex-col items-center gap-2">
        <div class="flex gap-4">
          <input
            v-for="(_, index) in 4"
            :key="index"
            :ref="(el) => { if (el) pinRefs[index] = el as HTMLInputElement }"
            :value="pinDigits[index]"
            type="text"
            inputmode="text"
            maxlength="1"
            class="size-16 rounded-[14px] border bg-transparent text-white text-center text-2xl font-semibold outline-none transition-all duration-500 ease-in-out"
            :class="'border-white/50 focus:border-cnx-primary-light focus:ring-[3px] focus:ring-cnx-primary-light/50 focus:bg-[#004750]/20 focus:shadow-[2px_0_8px_3px_rgba(84,202,180,0.25)]'"
            @input="handlePinInput(index, $event)"
            @keydown="handlePinKeydown(index, $event)"
            @paste="handlePaste"
          />
        </div>
        <p v-if="pinError" class="text-[#ff4e45] text-xs w-full text-left">{{ pinError }}</p>
      </div>

      <!-- Resend PIN -->
      <button
        type="button"
        class="text-sm font-semibold transition-colors"
        :class="canResend ? 'text-white underline hover:text-white/80 cursor-pointer' : 'text-[#c7c7c7] underline cursor-default'"
        :disabled="!canResend"
        @click="handleResend"
      >
        {{ canResend ? t('register.resendPin') : t('register.resendPinTimer', { seconds: resendTimer }) }}
      </button>
    </div>

    <!-- Buttons -->
    <div class="flex flex-col-reverse sm:flex-row gap-4 mt-12">
      <button
        type="button"
        class="w-full sm:flex-1 h-12 rounded-[14px] border border-cnx-primary-light text-white font-semibold text-base hover:bg-white/5 transition-colors"
        :disabled="loading"
        @click="emit('back')"
      >
        {{ t('register.back') }}
      </button>
      <button
        type="button"
        class="w-full sm:flex-1 h-12 rounded-[14px] bg-gradient-to-b from-cnx-primary-dark to-cnx-teal text-white font-semibold text-base transition-opacity flex items-center justify-center"
        :class="(pinFilled && !loading) ? 'hover:opacity-90' : 'opacity-40 cursor-not-allowed'"
        :disabled="!pinFilled || loading"
        @click="handleConfirm"
      >
        <div v-if="loading" class="size-6 rounded-full border-[3px] border-[#195850] border-t-[#35BEAD] animate-spin" />
        <span v-else>{{ t('register.confirm') }}</span>
      </button>
    </div>
  </div>
</template>
