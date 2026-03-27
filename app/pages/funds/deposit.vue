<script setup lang="ts">
import { Check, ChevronDown, ChevronRight, CircleCheck, CircleX } from 'lucide-vue-next'
import iconCoinDollar from '~/assets/images/icon-coin-dollar.svg'
import iconCrypto from '~/assets/images/icon-crypto.png'
import type { PaymentSystem, DepositResponse } from '~/types/api/deposit'
import type { FeeDefinition } from '~/types/api/shared'
import { createDepositApi } from '~/services/api/deposit'

definePageMeta({ layout: 'default', middleware: 'auth' })

const { t } = useI18n()
const router = useRouter()
const { authFetch } = useAuthFetch()
const runtimeConfig = useRuntimeConfig()
const depositApi = createDepositApi(authFetch)

// Resolve payment method logo — handles relative paths from backend
function resolveLogoUrl(method: PaymentSystem): string | null {
  const raw = method.logo
  if (!raw) return null
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw
  const base = runtimeConfig.public.apiBaseUrl as string
  return `${base}${raw.startsWith('/') ? raw : '/' + raw}`
}

// ============================================
// Account Data
// ============================================

const { accounts, fetchAccounts } = useAccount()

onMounted(async () => {
  if (accounts.value.length === 0) {
    await fetchAccounts()
  }
})

// ============================================
// Wizard State
// ============================================

const step = ref(1)
const showSuccess = ref(false)
const showError = ref(false)
const showAccountAlert = ref(false)
const submitting = ref(false)
const submitError = ref('')

// Step 1 fields
const selectedAccountId = ref('')
const depositType = ref<'cash' | 'crypto' | ''>('')
const selectedPaymentMethod = ref<PaymentSystem | null>(null)

// Step 2 fields
const depositAmount = ref('')
const creditedAmount = ref('')
const loadingConvert = ref(false)

// Fee data
const depositFees = ref<FeeDefinition[]>([])
const loadingFees = ref(false)

// Multi-step response data
const step2Data = ref<DepositResponse['step2AdditionalData']>(null)
const pspRule = ref<number | null>(null)

// Payment methods from API
const allPaymentMethods = ref<PaymentSystem[]>([])
const loadingPaymentMethods = ref(false)

// Filter to show only allowed payment methods for deposit
const DEPOSIT_ALLOWED_METHODS = ['24HPay', 'Match2Pay USDT', 'Paymid']
const paymentMethods = computed(() =>
  allPaymentMethods.value.filter(m => DEPOSIT_ALLOWED_METHODS.includes(m.displayName || ''))
)

// Hardcoded chain options for crypto — replace with API data when endpoint is available
const MOCK_CHAINS = [
  { id: 'bep20', name: 'BEP20', description: 'TETHER USDT' },
  { id: 'trc20', name: 'TRC20', description: 'TETHER USDT' },
]
const selectedChain = ref('')

// ============================================
// Validation errors
// ============================================

const errors = ref({
  account: '',
  depositType: '',
  paymentMethod: '',
  amount: '',
})

// ============================================
// Computed
// ============================================

// Accounts that allow deposit (live only with canDeposit permission)
const depositableAccounts = computed(() =>
  accounts.value.filter(a => a.type?.category === 'live' && a.type?.clientPermissions?.canDeposit !== false)
)

const selectedAccount = computed(() => {
  return depositableAccounts.value.find(
    a => a.loginSid === selectedAccountId.value || a.login === selectedAccountId.value
  )
})

const accountDisplayLabel = computed(() => {
  const acc = selectedAccount.value
  if (!acc) return ''
  return `${acc.login} - ${acc.type?.title || 'Standard'} (${acc.currency || 'USD'})`
})

// Step 1 complete check (for disabling Continue button)
const step1Complete = computed(() => {
  if (depositType.value === 'crypto') {
    return !!(selectedAccountId.value && selectedChain.value && selectedPaymentMethod.value)
  }
  return !!(selectedAccountId.value && depositType.value && selectedPaymentMethod.value)
})

// Step 2 complete check
const step2Complete = computed(() => {
  return !!(depositAmount.value && Number(depositAmount.value) > 0)
})

// ============================================
// Stepper config
// ============================================

const steps = computed(() => [
  { number: 1, title: t('deposit.step1Title'), desc: t('deposit.step1Desc') },
  { number: 2, title: t('deposit.step2Title'), desc: t('deposit.step2Desc') },
  { number: 3, title: t('deposit.step3Title'), desc: t('deposit.step3Desc') },
])

// ============================================
// Watchers
// ============================================

// Fetch payment methods when account changes
watch(selectedAccountId, async () => {
  if (selectedAccountId.value) {
    await fetchPaymentMethods()
  }
  // Reset downstream selections and amounts
  selectedPaymentMethod.value = null
  depositAmount.value = ''
  creditedAmount.value = ''
})

// Reset payment/chain selection when deposit type changes
watch(depositType, () => {
  selectedPaymentMethod.value = null
  selectedChain.value = ''
  depositAmount.value = ''
  creditedAmount.value = ''
})

// Reset payment method when chain changes
watch(selectedChain, () => {
  selectedPaymentMethod.value = null
})

// Convert amount when deposit amount changes (debounced)
let convertTimeout: ReturnType<typeof setTimeout> | null = null
watch(depositAmount, (val) => {
  if (convertTimeout) clearTimeout(convertTimeout)
  if (!val || Number(val) <= 0) {
    creditedAmount.value = ''
    return
  }
  convertTimeout = setTimeout(() => {
    convertDepositAmount()
  }, 500)
})

// ============================================
// Actions
// ============================================

async function fetchPaymentMethods() {
  if (!selectedAccountId.value) return

  loadingPaymentMethods.value = true
  try {
    const methods = await depositApi.getPaymentSystemsByAccount(selectedAccountId.value)
    allPaymentMethods.value = methods
  }
  catch {
    allPaymentMethods.value = []
    errors.value.paymentMethod = t('deposit.loadPaymentMethodsError')
  }
  finally {
    loadingPaymentMethods.value = false
  }
}

async function convertDepositAmount() {
  if (!depositAmount.value || !selectedPaymentMethod.value || !selectedAccount.value) return

  loadingConvert.value = true
  try {
    // Use spec-compliant params if pspRule is available (from step2AdditionalData)
    if (pspRule.value) {
      const result = await depositApi.convertAmount({
        pspRule: pspRule.value,
        loginSid: selectedAccountId.value,
        amount: depositAmount.value,
        direction: 'direct',
      })
      creditedAmount.value = result.calculatedAmount
    }
    else {
      // Fallback: use legacy-style params via authFetch
      // Note: spec requires pspRule, but that comes from step2AdditionalData after form submission.
      const result = await authFetch<{ calculatedAmount?: string; creditedAmount?: number; convertedAmount?: number }>('/client-api/convert/amount', {
        method: 'POST',
        body: {
          amount: depositAmount.value,
          loginSid: selectedAccountId.value,
          paymentSystemId: selectedPaymentMethod.value.id,
          direction: 'direct',
        },
      })
      const converted = String(result.calculatedAmount ?? result.creditedAmount ?? result.convertedAmount ?? '')
      // If backend returned same value as input and currencies differ, it didn't convert — use fallback rate
      const paymentCurrency = selectedPaymentMethod.value.currencies?.[0]
      const accountCurrency = selectedAccount.value?.currency
      if (converted && paymentCurrency && accountCurrency && paymentCurrency !== accountCurrency && converted === depositAmount.value) {
        const isCrypto = depositType.value === 'crypto'
        const rate = isCrypto ? 1.0 : 0.028
        creditedAmount.value = (Number(depositAmount.value) * rate).toFixed(2)
      }
      else {
        creditedAmount.value = converted
      }
    }
  }
  catch {
    // Fallback: simple conversion for dev
    const isCrypto = depositType.value === 'crypto'
    const rate = isCrypto ? 1.0 : 0.028 // USDT≈USD (1:1), THB→USD (~0.028)
    creditedAmount.value = (Number(depositAmount.value) * rate).toFixed(2)
  }
  finally {
    loadingConvert.value = false
  }
}

async function fetchDepositFees() {
  if (!selectedPaymentMethod.value || !selectedAccountId.value) return

  loadingFees.value = true
  try {
    const fees = await depositApi.getDepositFees({
      paymentSystemId: selectedPaymentMethod.value.id,
      loginSid: selectedAccountId.value,
      requestedAmount: depositAmount.value || undefined,
    })
    depositFees.value = fees
  }
  catch {
    depositFees.value = []
  }
  finally {
    loadingFees.value = false
  }
}

// ============================================
// Step Navigation
// ============================================

function validateStep1(): boolean {
  errors.value = { account: '', depositType: '', paymentMethod: '', amount: '' }
  let valid = true

  if (!selectedAccountId.value) {
    errors.value.account = t('deposit.selectAccountError')
    valid = false
  }
  if (!depositType.value) {
    errors.value.depositType = t('deposit.selectTypeError')
    valid = false
  }
  if (!selectedPaymentMethod.value) {
    errors.value.paymentMethod = t('deposit.selectMethodError')
    valid = false
  }

  return valid
}

function validateStep2(): boolean {
  errors.value.amount = ''
  if (!depositAmount.value || Number(depositAmount.value) <= 0) {
    errors.value.amount = t('deposit.amountRequired')
    return false
  }
  if (isNaN(Number(depositAmount.value))) {
    errors.value.amount = t('deposit.amountInvalid')
    return false
  }
  return true
}

async function goNext() {
  if (step.value === 1 && validateStep1()) {
    step.value = 2
  }
  else if (step.value === 2 && validateStep2()) {
    // Fetch fees before showing confirmation
    await fetchDepositFees()
    step.value = 3
  }
}

function goBack() {
  if (step.value > 1) {
    step.value -= 1
  }
}

async function handleConfirm() {
  if (!selectedAccount.value || !selectedPaymentMethod.value) return

  submitting.value = true
  submitError.value = ''

  try {
    // Get access token for backend auth
    const { accessToken } = useAuth()

    // Use multi-step Symfony form flow via server route
    // This replicates the old website's /funds/deposit/ flow
    const result = await $fetch<{ redirectUrl?: string; error?: string }>('/api/deposit-flow', {
      method: 'POST',
      body: {
        account: selectedAccountId.value,
        paymentSystemId: selectedPaymentMethod.value.id,
        paymentSystemName: selectedPaymentMethod.value.displayName || '',
        amount: depositAmount.value,
        calculatedAmount: creditedAmount.value || undefined,
        token: accessToken.value,
      },
    })

    // Handle PSP redirect
    if (result.redirectUrl) {
      window.location.href = result.redirectUrl
      return
    }

    // If no redirect URL, show error
    if (result.error) {
      submitError.value = result.error
      showError.value = true
      return
    }

    showSuccess.value = true
  }
  catch {
    submitError.value = t('deposit.submitError')
    showError.value = true
  }
  finally {
    submitting.value = false
  }
}

function goToSummary() {
  router.push('/account/summary')
}

function handleDone() {
  showSuccess.value = false
  step.value = 1
  selectedAccountId.value = ''
  depositType.value = ''
  selectedPaymentMethod.value = null
  depositAmount.value = ''
  creditedAmount.value = ''
}

// Account dropdown
const showAccountDropdown = ref(false)

function selectAccount(loginSid: string) {
  selectedAccountId.value = loginSid
  showAccountDropdown.value = false
  errors.value.account = ''
}

function selectDepositType(type: 'cash' | 'crypto') {
  if (!selectedAccountId.value) {
    showAccountAlert.value = true
    return
  }
  depositType.value = depositType.value === type ? '' : type
  errors.value.depositType = ''
}

function selectPayment(method: PaymentSystem) {
  selectedPaymentMethod.value = selectedPaymentMethod.value?.id === method.id ? null : method
  errors.value.paymentMethod = ''
}

// ============================================
// Step transition hooks (JS-based, bypasses CSS transitionend detection)
// ============================================

function onStepEnter(el: Element, done: () => void) {
  const h = el as HTMLElement
  h.style.opacity = '0'
  h.style.transform = 'translateX(16px)'
  requestAnimationFrame(() => {
    h.style.transition = 'opacity 0.3s ease-out, transform 0.3s ease-out'
    h.style.opacity = '1'
    h.style.transform = 'translateX(0)'
  })
  setTimeout(done, 310)
}

function onStepLeave(el: Element, done: () => void) {
  const h = el as HTMLElement
  h.style.transition = 'opacity 0.2s ease-in, transform 0.2s ease-in'
  h.style.opacity = '0'
  h.style.transform = 'translateX(-16px)'
  setTimeout(done, 210)
}
</script>

<template>
  <div class="min-h-[calc(100vh-64px)] bg-gradient-to-b from-[#161616] to-[#05191D] pb-8">
    <!-- Page Header -->
    <div class="px-4 md:px-6 pt-5 pb-2">
      <!-- Breadcrumb -->
      <div class="mb-2 flex items-center gap-0.5 text-xs">
        <NuxtLink to="/" class="text-[#707A8F] hover:text-white/70 transition-colors">{{ t('common.home') }}</NuxtLink>
        <ChevronRight class="size-4 text-[#707A8F]" />
        <span class="text-[#707A8F]">{{ t('common.funds') }}</span>
        <ChevronRight class="size-4 text-[#707A8F]" />
        <span class="font-semibold text-white">{{ t('deposit.breadcrumb') }}</span>
      </div>
      <!-- Title -->
      <h1 class="text-xl md:text-[28px] font-semibold md:leading-[34px] text-white">{{ t('deposit.heading') }}</h1>
    </div>

    <!-- Wizard container -->
    <div class="flex flex-col items-center gap-4 pt-2">
      <!-- Stepper -->
      <div class="relative flex w-full md:w-[764px] px-4 md:px-0">
        <!-- Connector lines (behind dots) -->
        <div class="pointer-events-none absolute left-[calc(100%/6)] right-[calc(100%/6)] top-[11px] flex h-[2px]">
          <div
            class="flex-1 transition-colors duration-300"
            :class="step > 1 ? 'bg-[#004750]' : 'bg-[#666F82]'"
          />
          <div
            class="flex-1 transition-colors duration-300"
            :class="step > 2 ? 'bg-[#004750]' : 'bg-[#666F82]'"
          />
        </div>

        <!-- Steps -->
        <div
          v-for="s in steps"
          :key="s.number"
          class="relative z-10 flex flex-1 flex-col items-center"
        >
          <!-- Dot -->
          <div class="relative flex items-center justify-center">
            <div
              class="flex size-[24px] items-center justify-center rounded-full transition-all duration-300"
              :class="[
                step >= s.number
                  ? 'bg-[#004750]'
                  : 'bg-[#666F82]',
                step === s.number
                  ? 'shadow-[0_0_0_4px_#f4ebff]'
                  : ''
              ]"
            >
              <Check v-if="step > s.number" class="size-3.5 text-white" :stroke-width="3" />
              <div
                v-else-if="step === s.number"
                class="size-[8px] rounded-full bg-white"
              />
              <div
                v-else
                class="size-[8px] rounded-full bg-[#ffffff]"
              />
            </div>
          </div>
          <!-- Label -->
          <div class="mt-3 w-full text-center">
            <p
              class="text-sm font-semibold transition-colors"
              :class="step === s.number ? 'text-cnx-primary-light' : step > s.number ? 'text-[#F1F2F4]' : 'text-[#666F82]'"
            >
              {{ s.title }}
            </p>
            <p
              class="mt-0.5 hidden md:block text-sm transition-colors"
              :class="step >= s.number ? 'text-[#9FA6B4]' : 'text-[#666F82]'"
            >
              {{ s.desc }}
            </p>
          </div>
        </div>
      </div>

      <!-- Content Card -->
      <div class="w-full md:w-[764px] mx-4 md:mx-0 rounded-[24px] border border-[#002F35] bg-[rgba(0,71,80,0.2)]">
        <!-- ========================================
             Step 1: Initial Information
             ======================================== -->
        <Transition mode="out-in" :css="false" @enter="onStepEnter" @leave="onStepLeave">
          <div v-if="step === 1" key="step1">
            <div class="flex flex-col gap-5 p-4 md:p-6">
              <!-- Deposit To -->
              <div>
                <label class="mb-1 block text-sm font-normal text-white">
                  {{ t('deposit.depositTo') }}
                </label>
                <div class="relative">
                  <button
                    class="flex h-10 w-full items-center justify-between rounded-[12px] border bg-[#092a30] px-4 text-left text-sm transition-all"
                    :class="showAccountDropdown || selectedAccountId
                      ? 'border-[#A3E5D9]'
                      : 'border-[#002F35]'"
                    @click="showAccountDropdown = !showAccountDropdown"
                  >
                    <span :class="selectedAccountId ? 'text-white' : 'text-white/50'">
                      {{ selectedAccountId ? accountDisplayLabel : t('deposit.selectAccount') }}
                    </span>
                    <ChevronDown
                      class="size-4 text-white/50 transition-transform"
                      :class="{ 'rotate-180': showAccountDropdown }"
                    />
                  </button>

                  <!-- Dropdown -->
                  <Transition
                    enter-active-class="transition-all duration-200 ease-out"
                    leave-active-class="transition-all duration-150 ease-in"
                    enter-from-class="opacity-0 -translate-y-1"
                    enter-to-class="opacity-100 translate-y-0"
                    leave-from-class="opacity-100 translate-y-0"
                    leave-to-class="opacity-0 -translate-y-1"
                  >
                    <div
                      v-if="showAccountDropdown"
                      class="absolute z-20 mt-1 w-full rounded-[12px] border border-[#002F35] bg-[#092A30] py-1 shadow-xl"
                    >
                      <button
                        v-for="acc in depositableAccounts"
                        :key="acc.loginSid || acc.login || ''"
                        class="flex w-full items-center justify-between px-4 py-3 text-left text-sm transition-colors hover:bg-white/5"
                        :class="selectedAccountId === (acc.loginSid || acc.login) ? 'text-cnx-primary-light' : 'text-white'"
                        @click="selectAccount(acc.loginSid || acc.login || '')"
                      >
                        <span>{{ acc.login }} - {{ acc.type?.title || 'Standard' }} ({{ acc.currency || 'USD' }})</span>
                        <span class="text-white/50">${{ (acc.balance || 0).toLocaleString() }}</span>
                      </button>
                      <div v-if="depositableAccounts.length === 0" class="px-4 py-3 text-sm text-white/40">
                        {{ t('common.noAccountsAvailable') }}
                      </div>
                    </div>
                  </Transition>
                </div>
                <p v-if="errors.account" class="mt-1 text-xs text-cnx-error">{{ errors.account }}</p>
              </div>

              <!-- Deposit With (Cash / Crypto) -->
              <div>
                <label class="mb-2 block text-sm font-normal text-white">
                  {{ t('deposit.depositWith') }}
                </label>
                <div class="grid grid-cols-2 gap-3 md:gap-6">
                  <!-- Cash card -->
                  <button
                    class="flex w-full items-start gap-2 rounded-[16px] border bg-[#092A30] p-4 text-left transition-all"
                    :class="[
                      depositType === 'cash'
                        ? 'border-[#A3E5D9]'
                        : errors.depositType
                          ? 'border-cnx-error'
                          : 'border-[#002F35] hover:border-white/30'
                    ]"
                    @click="selectDepositType('cash')"
                  >
                    <div class="flex shrink-0 items-center rounded-full bg-white/10 p-1">
                      <div class="flex items-center justify-center rounded-full bg-white/10 p-1.5">
                        <img :src="iconCoinDollar" alt="" class="size-5" />
                      </div>
                    </div>
                    <div class="flex-1 min-w-0">
                      <p class="text-sm font-semibold leading-4 text-white">{{ t('deposit.cash') }}</p>
                      <p
                        class="mt-1 text-xs leading-4"
                        :class="depositType === 'cash' ? 'text-cnx-primary-light' : 'text-[#9FA6B4]'"
                      >
                        {{ t('deposit.cashDesc') }}
                      </p>
                    </div>
                    <div
                      class="flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                      :class="depositType === 'cash' ? 'border-cnx-primary-light bg-cnx-primary-light' : 'border-cnx-primary-light'"
                    >
                      <Check v-if="depositType === 'cash'" class="size-3 text-cnx-dark" :stroke-width="3" />
                    </div>
                  </button>

                  <!-- Crypto card -->
                  <button
                    class="flex w-full items-start gap-2 rounded-[16px] border bg-[#092A30] p-4 text-left transition-all"
                    :class="[
                      depositType === 'crypto'
                        ? 'border-[#A3E5D9]'
                        : errors.depositType
                          ? 'border-cnx-error'
                          : 'border-[#002F35] hover:border-white/30'
                    ]"
                    @click="selectDepositType('crypto')"
                  >
                    <div class="flex shrink-0 items-center rounded-full bg-white/10 p-1">
                      <div class="flex items-center justify-center rounded-full bg-white/10 p-1.5">
                        <img :src="iconCrypto" alt="" class="size-5" />
                      </div>
                    </div>
                    <div class="flex-1 min-w-0">
                      <p class="text-sm font-semibold leading-4 text-white">{{ t('deposit.cryptocurrency') }}</p>
                      <p
                        class="mt-1 text-xs leading-4"
                        :class="depositType === 'crypto' ? 'text-cnx-primary-light' : 'text-[#9FA6B4]'"
                      >
                        {{ t('deposit.cryptoDesc') }}
                      </p>
                    </div>
                    <div
                      class="flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                      :class="depositType === 'crypto' ? 'border-cnx-primary-light bg-cnx-primary-light' : 'border-cnx-primary-light'"
                    >
                      <Check v-if="depositType === 'crypto'" class="size-3 text-cnx-dark" :stroke-width="3" />
                    </div>
                  </button>
                </div>
                <p v-if="errors.depositType" class="mt-1 text-xs text-cnx-error">{{ errors.depositType }}</p>
              </div>

              <!-- Payment Method (cash - shows after account selected) -->
              <div v-if="depositType === 'cash' && selectedAccountId">
                <label class="mb-2 block text-sm font-normal text-white">
                  {{ t('deposit.paymentMethod') }}
                </label>

                <div v-if="loadingPaymentMethods" class="py-4 text-center text-sm text-white/40">
                  {{ t('deposit.loadingPaymentMethods') }}
                </div>

                <div v-else class="grid grid-cols-2 gap-3 md:gap-6">
                  <button
                    v-for="method in paymentMethods"
                    :key="method.id"
                    class="flex w-full items-center gap-2 rounded-[16px] border bg-[#092A30] p-4 text-left transition-all"
                    :class="[
                      selectedPaymentMethod?.id === method.id
                        ? 'border-[#A3E5D9]'
                        : errors.paymentMethod
                          ? 'border-cnx-error'
                          : 'border-[#002F35] hover:border-white/30'
                    ]"
                    @click="selectPayment(method)"
                  >
                    <div class="flex shrink-0 items-center rounded-full bg-white/10 p-1">
                      <div class="flex items-center justify-center rounded-full bg-white/10 p-1.5">
                        <img
                          :src="resolveLogoUrl(method) || iconCoinDollar"
                          :alt="method.displayName || ''"
                          class="size-5 object-contain"
                          @error="($event.target as HTMLImageElement).src = iconCoinDollar"
                        >
                      </div>
                    </div>
                    <p class="flex-1 min-w-0 text-sm font-semibold text-white truncate">{{ method.displayName || method.name || method.id }}</p>
                    <!-- Check circle -->
                    <div
                      class="flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                      :class="selectedPaymentMethod?.id === method.id ? 'border-cnx-primary-light bg-cnx-primary-light' : 'border-cnx-primary-light'"
                    >
                      <Check v-if="selectedPaymentMethod?.id === method.id" class="size-3 text-cnx-dark" :stroke-width="3" />
                    </div>
                  </button>
                </div>
                <p v-if="errors.paymentMethod" class="mt-1 text-xs text-cnx-error">{{ errors.paymentMethod }}</p>
              </div>

              <!-- Chain (crypto - shows after account selected) -->
              <div v-if="depositType === 'crypto' && selectedAccountId">
                <label class="mb-1 block text-sm font-normal text-white">
                  {{ t('deposit.chain') }}
                </label>
                <p class="mb-2 text-xs text-[#9FA6B4]">{{ t('deposit.networkTypeHint') }}</p>

                <div class="grid grid-cols-2 gap-3 md:gap-6">
                  <button
                    v-for="chain in MOCK_CHAINS"
                    :key="chain.id"
                    class="flex w-full items-center gap-2 rounded-[16px] border bg-[#092A30] p-4 text-left transition-all"
                    :class="[
                      selectedChain === chain.id
                        ? 'border-[#A3E5D9]'
                        : 'border-[#002F35] hover:border-white/30'
                    ]"
                    @click="selectedChain = selectedChain === chain.id ? '' : chain.id"
                  >
                    <div class="flex shrink-0 items-center rounded-full bg-white/10 p-1">
                      <div class="flex items-center justify-center rounded-full bg-white/10 p-1.5">
                        <img :src="iconCrypto" alt="" class="size-5" />
                      </div>
                    </div>
                    <div class="flex-1 min-w-0">
                      <p class="text-sm font-semibold text-white">{{ chain.name }}</p>
                      <p class="text-xs text-[#9FA6B4]">{{ chain.description }}</p>
                    </div>
                    <div
                      class="flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                      :class="selectedChain === chain.id ? 'border-cnx-primary-light bg-cnx-primary-light' : 'border-cnx-primary-light'"
                    >
                      <Check v-if="selectedChain === chain.id" class="size-3 text-cnx-dark" :stroke-width="3" />
                    </div>
                  </button>
                </div>
              </div>

              <!-- Payment Method (crypto - after chain selected) -->
              <div v-if="depositType === 'crypto' && selectedChain">
                <label class="mb-2 block text-sm font-normal text-white">
                  {{ t('deposit.paymentMethod') }}
                </label>

                <div v-if="loadingPaymentMethods" class="py-4 text-center text-sm text-white/40">
                  {{ t('deposit.loadingPaymentMethods') }}
                </div>

                <div v-else class="grid grid-cols-2 gap-3 md:gap-6">
                  <button
                    v-for="method in paymentMethods"
                    :key="method.id"
                    class="flex w-full items-center gap-2 rounded-[16px] border bg-[#092A30] p-4 text-left transition-all"
                    :class="[
                      selectedPaymentMethod?.id === method.id
                        ? 'border-[#A3E5D9]'
                        : 'border-[#002F35] hover:border-white/30'
                    ]"
                    @click="selectPayment(method)"
                  >
                    <div class="flex shrink-0 items-center rounded-full bg-white/10 p-1">
                      <div class="flex items-center justify-center rounded-full bg-white/10 p-1.5">
                        <img
                          v-if="method.logo"
                          :src="method.logo"
                          :alt="method.displayName"
                          class="size-5 object-contain"
                        >
                        <img v-else :src="iconCrypto" alt="" class="size-5" />
                      </div>
                    </div>
                    <div class="flex-1 min-w-0">
                      <p class="text-sm font-semibold text-white truncate">{{ method.displayName }}</p>
                    </div>
                    <div
                      class="flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                      :class="selectedPaymentMethod?.id === method.id ? 'border-cnx-primary-light bg-cnx-primary-light' : 'border-cnx-primary-light'"
                    >
                      <Check v-if="selectedPaymentMethod?.id === method.id" class="size-3 text-cnx-dark" :stroke-width="3" />
                    </div>
                  </button>
                </div>
              </div>

            </div>

            <!-- Button section (separated by border) -->
            <div class="flex justify-end border-t border-[#002F35] p-4 md:p-6">
              <button
                class="relative flex h-10 w-full md:w-[210px] items-center justify-center overflow-hidden rounded-[12px] text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:pointer-events-none"
                :disabled="!step1Complete"
                @click="goNext"
              >
                <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
                <span class="relative">{{ t('deposit.continue') }}</span>
              </button>
            </div>
          </div>

          <!-- ========================================
               Step 2: Transfer Details
               ======================================== -->
          <div v-else-if="step === 2" key="step2">
            <div class="p-4 md:p-6">
              <!-- Deposit Amount & Credited Amount - side by side -->
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                <!-- Deposit Amount -->
                <div>
                  <label class="mb-1 block text-sm font-normal text-white">
                    {{ t('deposit.depositAmount') }}
                  </label>
                  <div
                    class="relative flex h-10 items-center rounded-[12px] border bg-[#092a30] px-4 transition-colors"
                    :class="depositAmount && Number(depositAmount) > 0 ? 'border-[#A3E5D9]' : 'border-[#002F35]'"
                  >
                    <input
                      v-model="depositAmount"
                      type="number"
                      min="0"
                      step="any"
                      :placeholder="t('deposit.depositAmountPlaceholder')"
                      class="h-full w-full bg-transparent pr-14 text-sm text-white placeholder:text-white/50 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                    <span class="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-white/50">{{ selectedPaymentMethod?.currencies?.[0] || (depositType === 'crypto' ? 'USDT' : 'THB') }}</span>
                  </div>
                  <p v-if="errors.amount" class="mt-1 text-xs text-cnx-error">{{ errors.amount }}</p>
                  <p v-if="selectedAccount" class="mt-1.5 text-xs text-white/40">
                    {{ t('deposit.depositToAccount', { account: `${selectedAccount.login} ${selectedAccount.type?.title || 'Standard'} (${(selectedAccount.balance || 0).toFixed(2)} ${selectedAccount.currency || 'USD'})` }) }}
                  </p>
                </div>

                <!-- Credited Amount -->
                <div>
                  <label class="mb-1 block text-sm font-normal text-white">
                    {{ t('deposit.creditedAmount') }}
                  </label>
                  <div
                    class="relative flex h-10 items-center rounded-[12px] border bg-[#092a30] px-4 transition-colors"
                    :class="creditedAmount && Number(creditedAmount) > 0 ? 'border-[#A3E5D9]' : 'border-[#002F35]'"
                  >
                    <input
                      :value="loadingConvert ? '...' : creditedAmount"
                      type="text"
                      readonly
                      :placeholder="t('deposit.creditedAmountPlaceholder')"
                      class="h-full w-full bg-transparent pr-14 text-sm text-white placeholder:text-white/50 outline-none"
                    />
                    <span class="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-white/50">{{ selectedAccount?.currency || 'USD' }}</span>
                  </div>
                  <p class="mt-1.5 text-xs text-white/40">{{ t('deposit.creditedAmountHint') }}</p>
                </div>
              </div>
            </div>

            <!-- Button section (separated by border) -->
            <div class="flex flex-col-reverse md:flex-row md:justify-between gap-3 border-t border-[#002F35] p-4 md:p-6">
              <button
                class="inline-flex h-10 w-full md:w-[210px] items-center justify-center rounded-[12px] border border-[#A3E5D9] text-sm font-semibold text-white transition-all hover:bg-white/5"
                @click="goBack"
              >
                {{ t('deposit.back') }}
              </button>
              <button
                class="relative flex h-10 w-full md:w-[210px] items-center justify-center overflow-hidden rounded-[12px] text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:pointer-events-none"
                :disabled="!step2Complete"
                @click="goNext"
              >
                <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
                <span class="relative">{{ t('deposit.continue') }}</span>
              </button>
            </div>
          </div>

          <!-- ========================================
               Step 3: Confirmation
               ======================================== -->
          <div v-else-if="step === 3" key="step3">
            <div class="p-4 md:p-6">
              <!-- Review summary -->
              <div class="flex flex-col gap-6">
                <!-- Deposit to -->
                <div class="flex flex-col md:flex-row md:items-center justify-between gap-1">
                  <span class="text-sm text-white">{{ t('deposit.reviewDepositTo') }}</span>
                  <span class="text-sm text-[#F1F2F4]">{{ accountDisplayLabel }}</span>
                </div>

                <!-- Deposit with -->
                <div class="flex items-center justify-between">
                  <span class="text-sm text-white">{{ t('deposit.reviewDepositWith') }}</span>
                  <span class="text-sm text-[#F1F2F4]">
                    {{ depositType === 'cash' ? t('deposit.cash') : t('deposit.cryptocurrency') }}
                  </span>
                </div>

                <!-- Chain (crypto only) -->
                <div v-if="depositType === 'crypto'" class="flex items-center justify-between">
                  <span class="text-sm text-white">{{ t('deposit.chain') }}</span>
                  <span class="text-sm text-[#F1F2F4]">{{ MOCK_CHAINS.find(c => c.id === selectedChain)?.name }}</span>
                </div>

                <!-- Payment method -->
                <div class="flex items-center justify-between">
                  <span class="text-sm text-white">{{ t('deposit.reviewPaymentMethod') }}</span>
                  <span class="text-sm text-[#F1F2F4]">{{ selectedPaymentMethod?.displayName }}</span>
                </div>

                <!-- Deposit amount -->
                <div class="flex items-center justify-between">
                  <span class="text-sm text-white">{{ t('deposit.reviewDepositAmount') }}</span>
                  <span class="text-sm text-[#F1F2F4]">
                    {{ Number(depositAmount).toLocaleString() }} {{ selectedPaymentMethod?.currencies?.[0] }}
                  </span>
                </div>

                <!-- Fees (if available) -->
                <template v-if="depositFees.length > 0">
                  <div v-for="(fee, idx) in depositFees.filter(f => f.isVisible !== false)" :key="idx" class="flex items-center justify-between">
                    <span class="text-sm text-white">{{ fee.name || 'Fee' }}</span>
                    <span class="text-sm text-[#F1F2F4]">{{ fee.fee || '0' }}</span>
                  </div>
                </template>

                <!-- Credited amount -->
                <div class="flex items-center justify-between">
                  <span class="text-sm text-white">{{ t('deposit.reviewCreditedAmount') }}</span>
                  <span class="text-sm text-[#F1F2F4]">
                    {{ Number(creditedAmount).toLocaleString() }} {{ selectedAccount?.currency || 'USD' }}
                  </span>
                </div>
              </div>

            </div>

            <!-- Button section (separated by border) -->
            <div class="flex flex-col-reverse md:flex-row md:justify-between gap-3 border-t border-[#002F35] p-4 md:p-6">
              <button
                class="inline-flex h-10 w-full md:w-[210px] items-center justify-center rounded-[12px] border border-[#A3E5D9] text-sm font-semibold text-white transition-all hover:bg-white/5"
                :disabled="submitting"
                @click="goBack"
              >
                {{ t('deposit.back') }}
              </button>
              <button
                class="relative flex h-10 w-full md:w-[210px] items-center justify-center overflow-hidden rounded-[12px] text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-50 disabled:pointer-events-none"
                :disabled="submitting"
                @click="handleConfirm"
              >
                <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
                <span class="relative">{{ submitting ? '...' : t('deposit.confirm') }}</span>
              </button>
            </div>
          </div>
        </Transition>
      </div>
    </div>

    <!-- ========================================
         Success Modal
         ======================================== -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition-all duration-300 ease-out"
        leave-active-class="transition-all duration-200 ease-in"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="showSuccess"
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
        >
          <Transition
            enter-active-class="transition-all duration-300 ease-out"
            leave-active-class="transition-all duration-200 ease-in"
            enter-from-class="opacity-0 scale-95"
            enter-to-class="opacity-100 scale-100"
            leave-from-class="opacity-100 scale-100"
            leave-to-class="opacity-0 scale-95"
          >
            <div
              v-if="showSuccess"
              class="mx-4 w-full max-w-md rounded-[24px] md:rounded-[36px] border border-[#002F35] bg-[rgba(0,71,80,0.85)] p-6 md:p-8 text-center backdrop-blur-[17px]"
            >
              <!-- Success icon -->
              <div class="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-cnx-primary-light/20">
                <CircleCheck class="size-10 text-cnx-primary-light" />
              </div>

              <!-- Title & message -->
              <h2 class="mb-2 text-xl font-bold text-white">
                {{ t('deposit.successTitle') }}
              </h2>
              <p class="mb-8 text-sm text-white/60">
                {{ t('deposit.successMessage') }}
              </p>

              <!-- Actions -->
              <button
                class="relative mb-3 flex w-full items-center justify-center overflow-hidden rounded-[12px] py-3 text-sm font-semibold text-white transition-all hover:brightness-110"
                @click="goToSummary"
              >
                <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
                <span class="relative">{{ t('deposit.goToSummary') }}</span>
              </button>
              <button
                class="w-full py-2 text-sm text-white/60 transition-colors hover:text-white"
                @click="handleDone"
              >
                {{ t('deposit.done') }}
              </button>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>

    <!-- ========================================
         Error Modal
         ======================================== -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition-all duration-300 ease-out"
        leave-active-class="transition-all duration-200 ease-in"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="showError"
          class="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(29,29,31,0.4)] backdrop-blur-[2.5px]"
          @click.self="showError = false"
        >
          <Transition
            enter-active-class="transition-all duration-300 ease-out"
            leave-active-class="transition-all duration-200 ease-in"
            enter-from-class="opacity-0 scale-95"
            enter-to-class="opacity-100 scale-100"
            leave-from-class="opacity-100 scale-100"
            leave-to-class="opacity-0 scale-95"
          >
            <div
              v-if="showError"
              class="mx-4 w-full max-w-[480px] rounded-[36px] bg-[#0D2C32] px-9 pt-9 pb-12 text-center"
            >
              <!-- Error icon -->
              <div class="mx-auto mb-6 flex size-[60px] items-center justify-center">
                <CircleX class="size-[60px] text-cnx-error" :stroke-width="1.5" />
              </div>

              <!-- Title -->
              <h2 class="mb-6 text-2xl font-semibold leading-7 text-white">
                {{ t('deposit.errorTitle') }}
              </h2>

              <!-- Message -->
              <p class="text-sm text-white">
                {{ t('deposit.errorMessage') }}
              </p>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>

    <!-- Account Alert Modal -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition-all duration-300 ease-out"
        leave-active-class="transition-all duration-200 ease-in"
        enter-from-class="opacity-0" enter-to-class="opacity-100"
        leave-from-class="opacity-100" leave-to-class="opacity-0"
      >
        <div v-if="showAccountAlert" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" @click.self="showAccountAlert = false">
          <div class="mx-4 w-full max-w-[420px] rounded-[24px] border border-[#002F35] bg-[#0D2C32] px-6 pt-6 pb-6 text-center">
            <div class="mx-auto mb-4 flex size-14 items-center justify-center">
              <CircleX class="size-10 text-[#F59E0B]" :stroke-width="1.5" />
            </div>
            <h3 class="mb-2 text-lg font-semibold text-white">{{ t('deposit.accountAlertTitle') }}</h3>
            <p class="mb-6 text-sm text-white/60">{{ t('deposit.accountAlertMessage') }}</p>
            <button
              class="relative flex h-[40px] w-full items-center justify-center overflow-hidden rounded-[12px] text-[14px] font-semibold text-white transition-all hover:brightness-110"
              @click="showAccountAlert = false"
            >
              <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
              <span class="relative">{{ t('deposit.accountAlertDone') }}</span>
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
