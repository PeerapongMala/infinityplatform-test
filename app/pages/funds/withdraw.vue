<script setup lang="ts">
import { Check, ChevronDown, ChevronRight, CircleCheck, CircleX, Plus } from 'lucide-vue-next'
import iconCoinDollar from '~/assets/images/icon-coin-dollar.svg'
import iconCrypto from '~/assets/images/icon-crypto.png'
import type { PaymentDetail, WithdrawPaymentSystem } from '~/types/api/withdraw'
import type { FeeDefinition } from '~/types/api/shared'
import { createWithdrawApi } from '~/services/api/withdraw'

definePageMeta({ layout: 'default', middleware: 'auth' })

const { t } = useI18n()
const router = useRouter()
const { authFetch } = useAuthFetch()
const withdrawApi = createWithdrawApi(authFetch)

// ============================================
// Account Data
// ============================================

const { accounts, fetchAccounts } = useAccount()
const { user } = useProfile()
const clientName = computed(() => {
  if (!user.value) return ''
  return `${user.value.firstName || ''} ${user.value.lastName || ''}`.trim()
})
const route = useRoute()

onMounted(async () => {
  if (accounts.value.length === 0) {
    await fetchAccounts()
  }
  // Auto-select account from Account Summary page
  const loginSid = route.query.loginSid as string
  if (loginSid) {
    // Find the matching account to use correct loginSid format
    const matchedAccount = withdrawableAccounts.value.find(
      a => a.loginSid === loginSid || a.login === loginSid
    )
    if (matchedAccount) {
      selectedAccountId.value = matchedAccount.loginSid || matchedAccount.login || loginSid
      // Wait for watcher to fetch data, then auto-load payment systems
      await fetchAvailableAmount()
      await fetchWithdrawPaymentSystems()
      await fetchPaymentDetails()
    }
  }
})

// Only live accounts can withdraw (demo accounts have no real funds)
const withdrawableAccounts = computed(() =>
  accounts.value.filter(a => a.type?.category === 'live')
)

// ============================================
// Wizard State
// ============================================

const step = ref(1)
const showSuccess = ref(false)
const showTimeout = ref(false)
const showAccountAlert = ref(false)
const submitting = ref(false)
const submitError = ref('')

// Step 1 fields
const selectedAccountId = ref('')
const withdrawCategory = ref<'cash' | 'bep20' | 'trc20' | ''>('')
const selectedPaymentSystem = ref<WithdrawPaymentSystem | null>(null)
const selectedPaymentDetail = ref<PaymentDetail | null>(null)

// Payment systems from API
const withdrawPaymentSystems = ref<WithdrawPaymentSystem[]>([])
const loadingPaymentSystems = ref(false)

// Category → PSP displayName keywords (substring match)
// Cash: fiat PSPs only. BEP20/TRC20: USDT crypto variants only (exclude USDC).
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  cash: ['24HPay', 'Paymid', 'D24-LATAM'],
  bep20: ['USDT BEP20'],
  trc20: ['USDT TRC20'],
}

// PSP ID → Display Name mapping (PS01-PS17+ from FXBO backoffice "List of payment system.xlsx")
const PSP_DISPLAY_NAMES: Record<number, string> = {
  133: 'PS01',  // Paymid
  132: 'PS02',  // 24HPay
  128: 'PS03',  // Match2Pay USDC-SY
  127: 'PS04',  // M2P USDC BEP20-SY
  125: 'PS05',  // ABSA Bank Transfer-SY
  119: 'PS06',  // M2P USDT BEP20-SY
  118: 'PS07',  // M2P USDT TRC20-SY
  115: 'PS08',  // Match2Pay USDT-SY
  34: 'PS09',   // Match2Pay USDC
  33: 'PS10',   // M2P USDC BEP20
  20: 'PS11',   // Manual LAK
  19: 'PS12',   // Manual THB
  13: 'PS13',   // Manual USD
  9: 'PS14',    // M2P USDT TRC20
  8: 'PS15',    // M2P USDT BEP20
  5: 'PS16',    // Match2Pay USDT
  2: 'PS17',    // 5PAY Fiat
  139: 'PS01',  // Paymid withdrawals (alias of Paymid)
  // D24-LATAM (ID 130) — not in Excel mapping, fallback to raw displayName
}

function getPspDisplayName(ps: WithdrawPaymentSystem): string {
  return (PSP_DISPLAY_NAMES as Record<number, string>)[ps.id!] || ps.displayName || String(ps.id)
}

// Filtered PSPs based on selected category (deduplicate by display name)
const filteredPaymentSystems = computed(() => {
  if (!withdrawCategory.value) return []
  const keywords = CATEGORY_KEYWORDS[withdrawCategory.value] || []
  const matched = withdrawPaymentSystems.value.filter(ps =>
    keywords.some(kw => (ps.displayName || '').includes(kw))
  )
  const seen = new Set<string>()
  return matched.filter(ps => {
    const name = getPspDisplayName(ps)
    if (seen.has(name)) return false
    seen.add(name)
    return true
  })
})

// Step 2 fields
const withdrawAmount = ref('')
const creditedAmount = ref('')
const creditedCurrency = ref('')
const loadingConvert = ref(false)

// Step 3 fields
const confirmChecked = ref(false)

// Payment details from API
const paymentDetails = ref<PaymentDetail[]>([])
const loadingPaymentDetails = ref(false)

// Wallet info
const availableAmount = ref(0)
const minWithdrawAmount = ref<number | null>(null)
const maxWithdrawAmount = ref<number | null>(null)
const walletCurrency = ref('USD')
const pspRuleDescription = ref('')

// Fee data
const withdrawFees = ref<FeeDefinition[]>([])
const loadingFees = ref(false)
const pspRule = ref<number | null>(null)

// ============================================
// Validation errors
// ============================================

const errors = ref({
  account: '',
  withdrawType: '',
  paymentDetail: '',
  amount: '',
  confirm: '',
})

// ============================================
// Computed
// ============================================

const selectedAccount = computed(() => {
  return withdrawableAccounts.value.find(
    a => a.loginSid === selectedAccountId.value || a.login === selectedAccountId.value,
  )
})

const accountDisplayLabel = computed(() => {
  const acc = selectedAccount.value
  if (!acc) return ''
  const name = clientName.value
  const balance = (acc.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })
  return name
    ? `${name} | ${acc.login} (${balance} ${acc.currency || 'USD'})`
    : `${acc.login} (${balance} ${acc.currency || 'USD'})`
})

const step1Complete = computed(() => {
  return !!(selectedAccountId.value && selectedPaymentSystem.value && selectedPaymentDetail.value)
})

// Filter payment details to match selected PSP's configId
const matchedPaymentDetails = computed(() => {
  if (!selectedPaymentSystem.value) return []
  const pspConfigId = selectedPaymentSystem.value.paymentDetailsConfigId
  if (!pspConfigId) return paymentDetails.value
  return paymentDetails.value.filter(pd => {
    const pdConfigId = pd.uploadConfig?.id
    return pdConfigId === pspConfigId
  })
})

const step2Complete = computed(() => {
  return !!(withdrawAmount.value && Number(withdrawAmount.value) > 0)
})

// ============================================
// Stepper config
// ============================================

const steps = computed(() => [
  { number: 1, title: t('withdraw.step1Title'), desc: t('withdraw.step1Desc') },
  { number: 2, title: t('withdraw.step2Title'), desc: t('withdraw.step2Desc') },
  { number: 3, title: t('withdraw.step3Title'), desc: t('withdraw.step3Desc') },
])

// ============================================
// Watchers
// ============================================

watch(selectedAccountId, async () => {
  if (selectedAccountId.value) {
    await fetchAvailableAmount()
    await fetchWithdrawPaymentSystems()
    await fetchPaymentDetails()
  }
  withdrawCategory.value = ''
  selectedPaymentSystem.value = null
  selectedPaymentDetail.value = null
})

// Reset PSP when category changes, auto-select if only 1 PSP
watch(withdrawCategory, () => {
  selectedPaymentSystem.value = null
  selectedPaymentDetail.value = null
  // Auto-select if only 1 PSP in this category
  if (withdrawCategory.value && filteredPaymentSystems.value.length === 1) {
    selectedPaymentSystem.value = filteredPaymentSystems.value[0] as any
  }
})

watch(selectedPaymentSystem, async () => {
  selectedPaymentDetail.value = null
  withdrawAmount.value = ''
  creditedAmount.value = ''
  creditedCurrency.value = ''
  minWithdrawAmount.value = null
  maxWithdrawAmount.value = null
  pspRuleDescription.value = ''
  // Fetch min/max for new payment system
  if (selectedPaymentSystem.value && selectedAccountId.value) {
    try {
      const result = await withdrawApi.getWithdrawalDetail({
        loginSid: selectedAccountId.value,
        amount: 0,
        currency: selectedAccount.value?.currency || 'USD',
        paymentDetailsId: null,
        paymentSystemId: selectedPaymentSystem.value.id ?? null,
      })
      if (result.minAmount != null) minWithdrawAmount.value = result.minAmount
      if (result.maxAmount != null) maxWithdrawAmount.value = result.maxAmount
      if (result.ruleDescription) pspRuleDescription.value = result.ruleDescription
    }
    catch {
      // min/max not available — non-critical, continue without
    }
  }
})

// Convert amount when withdraw amount changes (debounced)
let convertTimeout: ReturnType<typeof setTimeout> | null = null
watch(withdrawAmount, (val) => {
  if (convertTimeout) clearTimeout(convertTimeout)
  if (!val || Number(val) <= 0) {
    creditedAmount.value = ''
  creditedCurrency.value = ''
    return
  }
  convertTimeout = setTimeout(() => {
    convertWithdrawAmount()
  }, 500)
})

// ============================================
// Actions
// ============================================

async function fetchAvailableAmount() {
  if (!selectedAccountId.value) return
  const accountBalance = selectedAccount.value?.balance ?? 0
  walletCurrency.value = selectedAccount.value?.currency || 'USD'
  try {
    const result = await withdrawApi.getAvailableAmount(selectedAccountId.value)
    const apiAmount = result.availableAmount ?? 0
    availableAmount.value = apiAmount > 0 ? apiAmount : accountBalance
  }
  catch {
    availableAmount.value = accountBalance
  }
}

async function fetchWithdrawPaymentSystems() {
  if (!selectedAccountId.value) return
  loadingPaymentSystems.value = true
  try {
    const WITHDRAW_ALLOWED_IDS = [130, 132, 8, 9, 133, 139]
    const systems = await withdrawApi.getPaymentSystemsByAccount(selectedAccountId.value)
    withdrawPaymentSystems.value = systems.filter(s => s.id != null && WITHDRAW_ALLOWED_IDS.includes(s.id))
  }
  catch {
    withdrawPaymentSystems.value = []
    errors.value.withdrawType = t('common.errorLoadFailed')
  }
  finally {
    loadingPaymentSystems.value = false
  }
}

async function fetchPaymentDetails() {
  loadingPaymentDetails.value = true
  try {
    const details = await withdrawApi.getPaymentDetails()
    paymentDetails.value = details
  }
  catch {
    paymentDetails.value = []
    errors.value.paymentDetail = t('common.errorLoadFailed')
  }
  finally {
    loadingPaymentDetails.value = false
  }
}

async function convertWithdrawAmount() {
  if (!withdrawAmount.value || !selectedAccount.value) return

  loadingConvert.value = true
  try {
    // Use withdrawal/detail API to get credited amount, fees, and pspRule
    const result = await withdrawApi.getWithdrawalDetail({
      loginSid: selectedAccountId.value,
      amount: Number(withdrawAmount.value),
      currency: selectedAccount.value.currency || 'USD',
      paymentDetailsId: selectedPaymentDetail.value?.id ?? null,
      paymentSystemId: selectedPaymentSystem.value?.id ?? null,
    })

    // Store pspRule for later use
    if (result.pspRuleId) {
      pspRule.value = result.pspRuleId
    }

    // Update min/max amounts if provided
    if (result.minAmount != null) {
      minWithdrawAmount.value = result.minAmount
    }

    // Store vendor currency from API (the currency PSP actually pays out)
    if (result.vendorCurrency) {
      creditedCurrency.value = result.vendorCurrency
    }

    // Calculate credited amount from rate or use same amount
    if (result.rate && result.rate !== 1) {
      creditedAmount.value = String((Number(withdrawAmount.value) * result.rate).toFixed(2))
    }
    else if (result.amount != null) {
      creditedAmount.value = String(result.amount)
    }
    else {
      // Same currency — credited = withdraw amount (fees deducted separately)
      creditedAmount.value = withdrawAmount.value
    }

    // Store fees for later display
    if (result.fees) {
      withdrawFees.value = result.fees
    }
  }
  catch {
    creditedAmount.value = ''
  creditedCurrency.value = ''
    errors.value.amount = t('withdraw.convertError')
  }
  finally {
    loadingConvert.value = false
  }
}

async function fetchWithdrawFees() {
  if (!selectedPaymentSystem.value || !selectedAccountId.value) return

  loadingFees.value = true
  try {
    const fees = await withdrawApi.getPayoutFees({
      paymentSystemId: selectedPaymentSystem.value.id,
      loginSid: selectedAccountId.value,
      currency: selectedAccount.value?.currency || 'USD',
      requestedAmount: withdrawAmount.value || undefined,
    })
    withdrawFees.value = fees
  }
  catch {
    withdrawFees.value = []
    // fees not available — non-critical, continue without
  }
  finally {
    loadingFees.value = false
  }
}

// ============================================
// Step Navigation
// ============================================

function validateStep1(): boolean {
  errors.value = { account: '', withdrawType: '', paymentDetail: '', amount: '', confirm: '' }
  let valid = true

  if (!selectedAccountId.value) {
    errors.value.account = t('withdraw.selectAccountError')
    valid = false
  }
  if (!selectedPaymentSystem.value) {
    errors.value.withdrawType = t('withdraw.selectTypeError')
    valid = false
  }
  if (!selectedPaymentDetail.value) {
    errors.value.paymentDetail = t('withdraw.selectPaymentDetailError')
    valid = false
  }

  return valid
}

function validateStep2(): boolean {
  errors.value.amount = ''
  const amount = Number(withdrawAmount.value)
  if (!withdrawAmount.value || amount <= 0) {
    errors.value.amount = t('withdraw.amountRequired')
    return false
  }
  if (isNaN(amount)) {
    errors.value.amount = t('withdraw.amountInvalid')
    return false
  }
  if (minWithdrawAmount.value != null && amount < minWithdrawAmount.value) {
    errors.value.amount = t('withdraw.minAmountError', { amount: minWithdrawAmount.value.toFixed(2), currency: walletCurrency.value })
    return false
  }
  if (maxWithdrawAmount.value != null && maxWithdrawAmount.value > 0 && amount > maxWithdrawAmount.value) {
    errors.value.amount = t('withdraw.maxAmountError', { amount: maxWithdrawAmount.value.toFixed(2), currency: walletCurrency.value })
    return false
  }
  if (availableAmount.value > 0 && amount > availableAmount.value) {
    errors.value.amount = t('withdraw.insufficientBalance', { amount: availableAmount.value.toFixed(2), currency: walletCurrency.value })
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
    await fetchWithdrawFees()
    step.value = 3
  }
}

function goBack() {
  if (step.value > 1) {
    step.value -= 1
  }
}

async function handleConfirm() {
  if (!confirmChecked.value) {
    errors.value.confirm = t('withdraw.confirmRequired')
    return
  }
  if (!selectedAccount.value || !selectedPaymentSystem.value) return

  submitting.value = true
  submitError.value = ''

  const TIMEOUT_MS = 5 * 60 * 1000 // 5 minutes
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    const { accessToken } = useAuth()

    // Use multi-step Symfony form flow via server route
    const result = await $fetch<{ success?: boolean; transactionId?: string | null; error?: string; fieldErrors?: string[] }>('/api/withdraw-flow', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken.value}` },
      body: {
        account: selectedAccountId.value,
        paymentSystemId: selectedPaymentSystem.value.id,
        paymentSystemName: selectedPaymentSystem.value.displayName,
        amount: withdrawAmount.value,
        paymentDetailsId: selectedPaymentDetail.value?.id || '',
      },
      signal: controller.signal,
    })

    if (result.error) {
      submitError.value = t('withdraw.submitErrorDetail')
      return
    }

    showSuccess.value = true
  }
  catch (err: any) {
    if (err?.name === 'AbortError' || controller.signal.aborted) {
      showTimeout.value = true
    }
    else {
      submitError.value = t('withdraw.submitError')
    }
  }
  finally {
    clearTimeout(timeoutId)
    submitting.value = false
  }
}

function goToHistory() {
  router.push('/funds/history')
}

function handleDone() {
  showSuccess.value = false
  step.value = 1
  selectedAccountId.value = ''
  selectedPaymentSystem.value = null
  selectedPaymentDetail.value = null
  withdrawAmount.value = ''
  creditedAmount.value = ''
  creditedCurrency.value = ''
  confirmChecked.value = false
}

// Account dropdown
const showAccountDropdown = ref(false)
const showPaymentDetailDropdown = ref(false)

function selectAccount(loginSid: string) {
  selectedAccountId.value = loginSid
  showAccountDropdown.value = false
  errors.value.account = ''
}

function selectWithdrawCategory(cat: 'cash' | 'bep20' | 'trc20') {
  if (!selectedAccountId.value) {
    showAccountAlert.value = true
    return
  }
  withdrawCategory.value = withdrawCategory.value === cat ? '' : cat
  errors.value.withdrawType = ''
}

function selectPaymentSystem(ps: WithdrawPaymentSystem) {
  selectedPaymentSystem.value = selectedPaymentSystem.value?.id === ps.id ? null : ps
  errors.value.withdrawType = ''
}

function selectPaymentDetail(detail: PaymentDetail) {
  selectedPaymentDetail.value = detail
  showPaymentDetailDropdown.value = false
  errors.value.paymentDetail = ''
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

// Withdraw type display label for review (PS01-PS17+ mapping)
const withdrawTypeLabel = computed(() => {
  if (!selectedPaymentSystem.value) return ''
  return getPspDisplayName(selectedPaymentSystem.value)
})

// Payout currency (what the user receives) — prefer vendorCurrency from API
const payoutCurrency = computed(() => {
  return creditedCurrency.value || selectedPaymentSystem.value?.currencies?.[0] || selectedAccount.value?.currency || 'USD'
})
</script>

<template>
  <div class="min-h-[calc(100vh-64px)] bg-gradient-to-b from-cnx-page-bg-start to-cnx-page-bg-end pb-8">
    <!-- Page Header -->
    <div class="px-4 md:px-6 pt-5 pb-2">
      <!-- Breadcrumb -->
      <div class="mb-2 flex items-center gap-0.5 text-xs">
        <NuxtLink to="/" class="text-[#707A8F] hover:text-white/70 transition-colors">{{ t('common.home') }}</NuxtLink>
        <ChevronRight class="size-4 text-[#707A8F]" />
        <span class="text-[#707A8F]">{{ t('common.funds') }}</span>
        <ChevronRight class="size-4 text-[#707A8F]" />
        <span class="font-semibold text-white">{{ t('withdraw.breadcrumb') }}</span>
      </div>
      <!-- Title -->
      <h1 class="text-xl md:text-[28px] font-semibold md:leading-[34px] text-white">{{ t('withdraw.heading') }}</h1>
    </div>

    <!-- Wizard container -->
    <div class="flex flex-col items-center gap-4 pt-2">
      <!-- Stepper -->
      <div class="relative flex w-full md:w-[764px] px-4 md:px-0">
        <!-- Connector lines -->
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
          <div class="relative flex items-center justify-center">
            <div
              class="flex size-[24px] items-center justify-center rounded-full transition-all duration-300"
              :class="[
                step >= s.number ? 'bg-[#004750]' : 'bg-[#344054]',
                step === s.number ? 'shadow-[0_0_0_4px_#f4ebff]' : ''
              ]"
            >
              <Check v-if="step > s.number" class="size-3.5 text-white" :stroke-width="3" />
              <div v-else-if="step === s.number" class="size-[8px] rounded-full bg-white" />
              <div v-else class="size-[8px] rounded-full bg-[#ffffff]" />
            </div>
          </div>
          <div class="mt-3 w-full text-center">
            <p
              class="text-sm font-medium transition-colors"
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
      <div class="w-full md:w-[764px] mx-4 md:mx-0 rounded-[24px] border border-cnx-card-border bg-[rgba(0,71,80,0.2)]">
        <!-- ========================================
             Step 1: Initial Information
             ======================================== -->
        <Transition mode="out-in" :css="false" @enter="onStepEnter" @leave="onStepLeave">
          <div v-if="step === 1" key="step1">
            <div class="flex flex-col gap-5 p-4 md:p-6">
              <!-- Withdraw From -->
              <div>
                <label class="mb-1 block text-sm font-normal text-white">
                  {{ t('withdraw.withdrawFrom') }}
                </label>
                <div class="relative">
                  <button
                    class="flex h-10 w-full items-center justify-between rounded-[12px] border bg-cnx-input-bg px-4 text-left text-sm transition-all"
                    :class="showAccountDropdown || selectedAccountId
                      ? 'border-[#A3E5D9]'
                      : 'border-cnx-card-border'"
                    @click="showAccountDropdown = !showAccountDropdown"
                  >
                    <span :class="selectedAccountId ? 'text-white' : 'text-white/50'">
                      {{ selectedAccountId ? accountDisplayLabel : t('withdraw.selectAccount') }}
                    </span>
                    <ChevronDown
                      class="size-4 text-white/50 transition-transform"
                      :class="{ 'rotate-180': showAccountDropdown }"
                    />
                  </button>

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
                      class="absolute z-20 mt-1 w-full rounded-[12px] border border-cnx-card-border bg-cnx-input-bg py-1 shadow-xl"
                    >
                      <button
                        v-for="acc in withdrawableAccounts"
                        :key="acc.loginSid || acc.login || ''"
                        class="flex w-full items-center justify-between px-4 py-3 text-left text-sm transition-colors hover:bg-white/5"
                        :class="selectedAccountId === (acc.loginSid || acc.login) ? 'text-cnx-primary-light' : 'text-white'"
                        @click="selectAccount(acc.loginSid || acc.login || '')"
                      >
                        <span>{{ clientName ? `${clientName} | ` : '' }}{{ acc.login }} ({{ (acc.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 }) }} {{ acc.currency || 'USD' }})</span>
                      </button>
                      <div v-if="withdrawableAccounts.length === 0" class="px-4 py-3 text-sm text-white/40">
                        {{ t('common.noAccountsAvailable') }}
                      </div>
                    </div>
                  </Transition>
                </div>
                <p v-if="errors.account" class="mt-1 text-xs text-cnx-error">{{ errors.account }}</p>
              </div>

              <!-- Withdraw With — Category selection (Cash / BEP20 / TRC20) -->
              <div>
                <label class="mb-2 block text-sm font-normal text-white">
                  {{ t('withdraw.withdrawWith') }}
                </label>

                <div v-if="loadingPaymentSystems" class="py-4 text-center text-sm text-white/40">
                  {{ t('withdraw.loadingPaymentSystems') || 'Loading...' }}
                </div>

                <div v-else class="flex flex-col gap-4">
                  <!-- 3 Category buttons -->
                  <div class="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
                    <!-- Cash -->
                    <button
                      class="flex w-full items-center gap-2 rounded-[16px] border bg-cnx-input-bg p-4 text-left transition-all"
                      :class="withdrawCategory === 'cash' ? 'border-[#A3E5D9]' : 'border-cnx-card-border hover:border-white/30'"
                      @click="selectWithdrawCategory('cash')"
                    >
                      <div class="flex shrink-0 items-center rounded-full bg-white/10 p-1">
                        <div class="flex items-center justify-center rounded-full bg-white/10 p-1.5">
                          <img :src="iconCoinDollar" alt="" class="size-5" />
                        </div>
                      </div>
                      <div class="flex-1 min-w-0">
                        <p class="text-sm font-semibold leading-4 text-white">{{ t('withdraw.cash') }}</p>
                      </div>
                      <div
                        class="flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                        :class="withdrawCategory === 'cash' ? 'border-cnx-primary-light bg-cnx-primary-light' : 'border-cnx-primary-light'"
                      >
                        <Check v-if="withdrawCategory === 'cash'" class="size-3 text-cnx-dark" :stroke-width="3" />
                      </div>
                    </button>

                    <!-- BEP20 -->
                    <button
                      class="flex w-full items-start gap-2 rounded-[16px] border bg-cnx-input-bg p-4 text-left transition-all"
                      :class="withdrawCategory === 'bep20' ? 'border-[#A3E5D9]' : 'border-cnx-card-border hover:border-white/30'"
                      @click="selectWithdrawCategory('bep20')"
                    >
                      <div class="flex shrink-0 items-center rounded-full bg-white/10 p-1">
                        <div class="flex items-center justify-center rounded-full bg-white/10 p-1.5">
                          <img :src="iconCrypto" alt="" class="size-5" />
                        </div>
                      </div>
                      <div class="flex-1 min-w-0">
                        <p class="text-sm font-semibold leading-4 text-white">{{ t('withdraw.bep20') }}</p>
                        <p class="mt-1 text-xs leading-4 text-[#9FA6B4]">{{ t('withdraw.bep20Desc') }}</p>
                      </div>
                      <div
                        class="flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                        :class="withdrawCategory === 'bep20' ? 'border-cnx-primary-light bg-cnx-primary-light' : 'border-cnx-primary-light'"
                      >
                        <Check v-if="withdrawCategory === 'bep20'" class="size-3 text-cnx-dark" :stroke-width="3" />
                      </div>
                    </button>

                    <!-- TRC20 -->
                    <button
                      class="flex w-full items-start gap-2 rounded-[16px] border bg-cnx-input-bg p-4 text-left transition-all"
                      :class="withdrawCategory === 'trc20' ? 'border-[#A3E5D9]' : 'border-cnx-card-border hover:border-white/30'"
                      @click="selectWithdrawCategory('trc20')"
                    >
                      <div class="flex shrink-0 items-center rounded-full bg-white/10 p-1">
                        <div class="flex items-center justify-center rounded-full bg-white/10 p-1.5">
                          <img :src="iconCrypto" alt="" class="size-5" />
                        </div>
                      </div>
                      <div class="flex-1 min-w-0">
                        <p class="text-sm font-semibold leading-4 text-white">{{ t('withdraw.trc20') }}</p>
                        <p class="mt-1 text-xs leading-4 text-[#9FA6B4]">{{ t('withdraw.trc20Desc') }}</p>
                      </div>
                      <div
                        class="flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                        :class="withdrawCategory === 'trc20' ? 'border-cnx-primary-light bg-cnx-primary-light' : 'border-cnx-primary-light'"
                      >
                        <Check v-if="withdrawCategory === 'trc20'" class="size-3 text-cnx-dark" :stroke-width="3" />
                      </div>
                    </button>
                  </div>

                </div>

                <p v-if="errors.withdrawType" class="mt-1 text-xs text-cnx-error">{{ errors.withdrawType }}</p>
              </div>

              <!-- Payment Method (PSP list for selected category) -->
              <div v-if="withdrawCategory && filteredPaymentSystems.length > 0">
                <label class="mb-2 block text-sm font-normal text-white">
                  {{ t('withdraw.paymentMethod') }}
                </label>
                <div class="flex flex-col gap-3">
                  <button
                    v-for="ps in filteredPaymentSystems"
                    :key="ps.id!"
                    class="flex w-full items-center gap-3 rounded-[16px] border bg-cnx-input-bg p-4 text-left transition-all"
                    :class="selectedPaymentSystem?.id === ps.id ? 'border-[#A3E5D9]' : 'border-cnx-card-border hover:border-white/30'"
                    @click="selectPaymentSystem(ps)"
                  >
                    <div class="flex shrink-0 items-center rounded-full bg-white/10 p-1">
                      <div class="flex items-center justify-center rounded-full bg-white/10 p-1.5">
                        <img :src="iconCoinDollar" alt="" class="size-5" />
                      </div>
                    </div>
                    <p class="flex-1 min-w-0 text-sm font-semibold text-white">{{ getPspDisplayName(ps) }}</p>
                    <div
                      class="flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                      :class="selectedPaymentSystem?.id === ps.id ? 'border-cnx-primary-light bg-cnx-primary-light' : 'border-cnx-primary-light'"
                    >
                      <Check v-if="selectedPaymentSystem?.id === ps.id" class="size-3 text-cnx-dark" :stroke-width="3" />
                    </div>
                  </button>
                </div>
                </div>

              <!-- Withdraw To (Payment Detail) -->
              <div>
                <label class="mb-1 block text-sm font-normal text-white">
                  {{ t('withdraw.withdrawTo') }}
                </label>
                <div class="flex flex-col md:flex-row gap-3 md:gap-6">
                  <!-- Dropdown -->
                  <div class="relative flex-1">
                    <button
                      class="flex h-10 w-full items-center justify-between rounded-[12px] border bg-cnx-input-bg px-4 text-left text-sm transition-all"
                      :class="showPaymentDetailDropdown || selectedPaymentDetail
                        ? 'border-[#A3E5D9]'
                        : 'border-cnx-card-border'"
                      @click="selectedAccountId ? (showPaymentDetailDropdown = !showPaymentDetailDropdown) : (showAccountAlert = true)"
                    >
                      <span :class="selectedPaymentDetail ? 'text-white' : 'text-white/50'">
                        {{ selectedPaymentDetail ? (selectedPaymentDetail.description || selectedPaymentDetail.number) : t('withdraw.selectPaymentDetail') }}
                      </span>
                      <ChevronDown
                        class="size-4 text-white/50 transition-transform"
                        :class="{ 'rotate-180': showPaymentDetailDropdown }"
                      />
                    </button>

                    <Transition
                      enter-active-class="transition-all duration-200 ease-out"
                      leave-active-class="transition-all duration-150 ease-in"
                      enter-from-class="opacity-0 -translate-y-1"
                      enter-to-class="opacity-100 translate-y-0"
                      leave-from-class="opacity-100 translate-y-0"
                      leave-to-class="opacity-0 -translate-y-1"
                    >
                      <div
                        v-if="showPaymentDetailDropdown"
                        class="absolute z-20 mt-1 w-full rounded-[12px] border border-cnx-card-border bg-cnx-input-bg py-1 shadow-xl"
                      >
                        <button
                          v-for="pd in matchedPaymentDetails"
                          :key="pd.id!"
                          class="flex w-full items-center px-4 py-3 text-left text-sm transition-colors hover:bg-white/5"
                          :class="selectedPaymentDetail?.id === pd.id ? 'text-cnx-primary-light' : 'text-white'"
                          @click="selectPaymentDetail(pd)"
                        >
                          {{ pd.description || pd.number || `ID: ${pd.id}` }}
                        </button>
                        <div v-if="matchedPaymentDetails.length === 0" class="px-4 py-3 text-center">
                          <p class="text-sm text-white/40 mb-2">{{ t('withdraw.noPaymentDetails') }}</p>
                          <button
                            class="text-sm text-cnx-primary-light hover:underline"
                            @click="showPaymentDetailDropdown = false; router.push('/profile/documents/upload-payment')"
                          >
                            + {{ t('withdraw.createPaymentDetail') }}
                          </button>
                        </div>
                      </div>
                    </Transition>
                  </div>

                  <!-- Create Payment Detail button -->
                  <button
                    class="flex h-10 w-full md:w-[210px] shrink-0 items-center justify-center gap-2 rounded-[12px] border border-cnx-primary-light text-sm font-semibold text-white transition-all hover:bg-white/5"
                    @click="router.push('/profile/documents/upload-payment')"
                  >
                    <Plus class="size-4" />
                    {{ t('withdraw.createPaymentDetail') }}
                  </button>
                </div>
                <p v-if="errors.paymentDetail" class="mt-1 text-xs text-cnx-error">{{ errors.paymentDetail }}</p>
              </div>
            </div>

            <!-- Button section -->
            <div class="flex justify-end border-t border-cnx-card-border p-4 md:p-6">
              <button
                class="relative flex h-10 w-full md:w-[210px] items-center justify-center overflow-hidden rounded-[12px] text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:pointer-events-none"
                :disabled="!step1Complete"
                @click="goNext"
              >
                <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
                <span class="relative">{{ t('withdraw.continue') }}</span>
              </button>
            </div>
          </div>

          <!-- ========================================
               Step 2: Transfer Details
               ======================================== -->
          <div v-else-if="step === 2" key="step2">
            <div class="p-4 md:p-6 pb-12">
              <div class="flex flex-col md:flex-row gap-4 md:gap-6">
                <!-- Withdraw Amount -->
                <div class="flex-1">
                  <label class="mb-1 block text-sm font-normal text-white">
                    {{ t('withdraw.withdrawAmount') }}
                  </label>
                  <div
                    class="relative flex h-10 items-center rounded-[12px] border bg-cnx-input-bg px-4 transition-colors"
                    :class="withdrawAmount && Number(withdrawAmount) > 0 ? 'border-[#A3E5D9]' : 'border-cnx-card-border'"
                  >
                    <input
                      v-model="withdrawAmount"
                      type="number"
                      min="0"
                      step="any"
                      :placeholder="t('withdraw.withdrawAmountPlaceholder')"
                      class="h-full w-full bg-transparent pr-14 text-sm text-white placeholder:text-white/50 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                    <span class="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-white">{{ walletCurrency }}</span>
                  </div>
                  <p v-if="errors.amount" class="mt-1 text-xs text-cnx-error">{{ errors.amount }}</p>
                  <div class="mt-2 space-y-1 text-xs text-[#C7C7C7]">
                    <p>{{ t('withdraw.walletInfo', { wallet: selectedAccount?.login || '', amount: (availableAmount ?? 0).toFixed(2), currency: walletCurrency }) }}</p>
                    <p v-if="minWithdrawAmount != null" class="text-[#F59E0B]">{{ t('withdraw.minAmount', { amount: minWithdrawAmount.toFixed(2), currency: walletCurrency }) }}</p>
                    <p v-if="pspRuleDescription" class="text-white/40">{{ pspRuleDescription }}</p>
                  </div>
                </div>

                <!-- Credited Amount -->
                <div class="flex-1">
                  <label class="mb-1 block text-sm font-normal text-white">
                    {{ t('withdraw.creditedAmount') }}
                  </label>
                  <div
                    class="relative flex h-10 items-center rounded-[12px] border bg-cnx-input-bg px-4 transition-colors"
                    :class="creditedAmount && Number(creditedAmount) > 0 ? 'border-[#A3E5D9]' : 'border-cnx-card-border'"
                  >
                    <input
                      :value="loadingConvert ? '...' : creditedAmount"
                      type="text"
                      readonly
                      :placeholder="t('withdraw.creditedAmountPlaceholder')"
                      class="h-full w-full bg-transparent pr-14 text-sm text-white placeholder:text-white/50 outline-none"
                    />
                    <span class="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-white">{{ payoutCurrency }}</span>
                  </div>
                  <p class="mt-2 text-xs text-[#C7C7C7]">{{ t('withdraw.creditedAmountHint') }}</p>
                </div>
              </div>
            </div>

            <!-- Button section -->
            <div class="flex flex-col-reverse md:flex-row md:justify-between gap-3 border-t border-cnx-card-border p-4 md:p-6">
              <button
                class="inline-flex h-10 w-full md:w-[210px] items-center justify-center rounded-[12px] border border-[#A3E5D9] text-sm font-semibold text-white transition-all hover:bg-white/5"
                @click="goBack"
              >
                {{ t('withdraw.back') }}
              </button>
              <button
                class="relative flex h-10 w-full md:w-[210px] items-center justify-center overflow-hidden rounded-[12px] text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:pointer-events-none"
                :disabled="!step2Complete"
                @click="goNext"
              >
                <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
                <span class="relative">{{ t('withdraw.continue') }}</span>
              </button>
            </div>
          </div>

          <!-- ========================================
               Step 3: Confirmation
               ======================================== -->
          <div v-else-if="step === 3" key="step3">
            <div class="p-4 md:p-6">
              <!-- Review summary (no dividers, spaced rows) -->
              <div class="space-y-6">
                <div class="flex items-center justify-between">
                  <span class="text-sm text-white">{{ t('withdraw.reviewWithdrawFrom') }}</span>
                  <span class="text-sm text-[#F1F2F4]">{{ accountDisplayLabel }}</span>
                </div>

                <div class="flex items-center justify-between">
                  <span class="text-sm text-white">{{ t('withdraw.reviewWithdrawWith') }}</span>
                  <span class="text-sm text-[#F1F2F4]">{{ withdrawTypeLabel }}</span>
                </div>

                <div v-if="selectedPaymentDetail" class="flex items-center justify-between">
                  <span class="text-sm text-white">{{ t('withdraw.reviewWithdrawTo') }}</span>
                  <span class="text-sm text-[#F1F2F4]">{{ selectedPaymentDetail.description || selectedPaymentDetail.number }}</span>
                </div>

                <div class="flex items-center justify-between">
                  <span class="text-sm text-white">{{ t('withdraw.reviewWithdrawAmount') }}</span>
                  <span class="text-sm text-[#F1F2F4]">{{ Number(withdrawAmount).toLocaleString() }} {{ walletCurrency }}</span>
                </div>

                <!-- Fees (if available) -->
                <template v-if="withdrawFees.length > 0">
                  <div v-for="(fee, idx) in withdrawFees.filter(f => f.isVisible !== false)" :key="idx" class="flex items-center justify-between">
                    <span class="text-sm text-white">{{ fee.name || t('common.fee') }}</span>
                    <span class="text-sm text-[#F1F2F4]">{{ fee.fee || '0' }}</span>
                  </div>
                </template>

                <div class="flex items-center justify-between">
                  <span class="text-sm text-white">{{ t('withdraw.reviewCreditedAmount') }}</span>
                  <span class="text-sm text-[#F1F2F4]">{{ Number(creditedAmount).toLocaleString() }} {{ payoutCurrency }}</span>
                </div>

                <!-- Checkbox disclaimer -->
                <div class="flex items-start gap-4 pt-6">
                  <button
                    class="flex size-5 shrink-0 items-center justify-center rounded-[6px] transition-colors"
                    :class="confirmChecked ? 'bg-cnx-primary-light' : 'border border-white/30 bg-transparent'"
                    @click="confirmChecked = !confirmChecked; errors.confirm = ''"
                  >
                    <Check v-if="confirmChecked" class="size-3.5 text-cnx-dark" :stroke-width="3" />
                  </button>
                  <p class="text-sm text-white leading-[18px]">
                    {{ t('withdraw.confirmDisclaimer') }}
                  </p>
                </div>
                <p v-if="errors.confirm" class="mt-1 text-xs text-cnx-error">{{ errors.confirm }}</p>
              </div>

              <!-- Error message -->
              <p v-if="submitError" class="mt-4 text-center text-sm text-cnx-error">{{ submitError }}</p>
            </div>

            <!-- Button section -->
            <div class="flex flex-col-reverse md:flex-row md:justify-between gap-3 border-t border-cnx-card-border p-4 md:p-6">
              <button
                class="inline-flex h-10 w-full md:w-[210px] items-center justify-center rounded-[12px] border border-[#A3E5D9] text-sm font-semibold text-white transition-all hover:bg-white/5"
                :disabled="submitting"
                @click="goBack"
              >
                {{ t('withdraw.back') }}
              </button>
              <button
                class="relative flex h-10 w-full md:w-[210px] items-center justify-center overflow-hidden rounded-[12px] text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-50 disabled:pointer-events-none"
                :disabled="submitting || !confirmChecked"
                @click="handleConfirm"
              >
                <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
                <span class="relative">{{ submitting ? '...' : t('withdraw.confirm') }}</span>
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
          class="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(29,29,31,0.85)] backdrop-blur-[2.5px]"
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
              class="mx-4 flex w-[604px] max-w-[calc(100vw-32px)] flex-col gap-9 rounded-[36px] bg-[rgba(0,71,80,0.2)] p-9 backdrop-blur-[17px]"
            >
              <!-- Content -->
              <div class="flex flex-col items-center gap-6">
                <!-- Success icon -->
                <CircleCheck class="size-[60px] text-cnx-primary-light" :stroke-width="1.5" />

                <!-- Title & message -->
                <div class="flex flex-col items-center gap-6 text-center text-white">
                  <h2 class="text-2xl font-semibold leading-7">
                    {{ t('withdraw.successTitle') }}
                  </h2>
                  <p class="whitespace-pre-line text-sm">
                    {{ t('withdraw.successMessage') }}
                  </p>
                </div>
              </div>

              <!-- Actions -->
              <div class="flex justify-center border-t border-cnx-card-border pt-6">
                <button
                  class="relative overflow-hidden rounded-[12px] px-4 py-3 text-sm font-semibold text-white transition-all hover:brightness-110"
                  @click="goToHistory"
                >
                  <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
                  <span class="relative">{{ t('withdraw.goToHistory') }}</span>
                </button>
              </div>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>

    <!-- ========================================
         Timeout Modal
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
          v-if="showTimeout"
          class="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(29,29,31,0.85)] backdrop-blur-[2.5px]"
          @click.self="showTimeout = false"
        >
          <div class="mx-4 flex w-[604px] max-w-[calc(100vw-32px)] flex-col gap-6 rounded-[36px] bg-[rgba(0,71,80,0.2)] p-9 backdrop-blur-[17px]">
            <div class="flex flex-col items-center gap-6">
              <CircleX class="size-[60px] text-cnx-error" :stroke-width="1.5" />
              <div class="flex flex-col items-center gap-3 text-center text-white">
                <h2 class="text-2xl font-semibold leading-7">{{ t('withdraw.errorTitle') }}</h2>
                <p class="text-sm text-white/60">{{ t('withdraw.errorMessage') }}</p>
              </div>
            </div>
          </div>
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
          <div class="mx-4 w-full max-w-[420px] rounded-[24px] border border-cnx-card-border bg-[#0D2C32] px-6 pt-6 pb-6 text-center">
            <div class="mx-auto mb-4 flex size-14 items-center justify-center">
              <CircleX class="size-10 text-[#F59E0B]" :stroke-width="1.5" />
            </div>
            <h3 class="mb-2 text-lg font-semibold text-white">{{ t('withdraw.accountAlertTitle') }}</h3>
            <p class="mb-6 text-sm text-white/60">{{ t('withdraw.accountAlertMessage') }}</p>
            <button
              class="relative flex h-[40px] w-full items-center justify-center overflow-hidden rounded-[12px] text-[14px] font-semibold text-white transition-all hover:brightness-110"
              @click="showAccountAlert = false"
            >
              <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
              <span class="relative">{{ t('withdraw.accountAlertDone') }}</span>
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
