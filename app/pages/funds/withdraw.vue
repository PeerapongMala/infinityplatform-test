<script setup lang="ts">
import { Check, ChevronDown, ChevronRight, CircleCheck, CircleX, Plus } from 'lucide-vue-next'
import iconCoinDollar from '~/assets/images/icon-coin-dollar.svg'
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

onMounted(async () => {
  if (accounts.value.length === 0) {
    await fetchAccounts()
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
const selectedPaymentSystem = ref<WithdrawPaymentSystem | null>(null)
const selectedPaymentDetail = ref<PaymentDetail | null>(null)

// Payment systems from API
const withdrawPaymentSystems = ref<WithdrawPaymentSystem[]>([])
const loadingPaymentSystems = ref(false)

// Step 2 fields
const withdrawAmount = ref('')
const creditedAmount = ref('')
const loadingConvert = ref(false)

// Step 3 fields
const confirmChecked = ref(false)

// Payment details from API
const paymentDetails = ref<PaymentDetail[]>([])
const loadingPaymentDetails = ref(false)

// Wallet info
const availableAmount = ref(0)
const minWithdrawAmount = ref(10)
const walletCurrency = ref('USD')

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
  return `${acc.login} - ${acc.type?.title || 'Standard'} (${acc.currency || 'USD'})`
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
  selectedPaymentSystem.value = null
  selectedPaymentDetail.value = null
})

watch(selectedPaymentSystem, () => {
  selectedPaymentDetail.value = null
  withdrawAmount.value = ''
  creditedAmount.value = ''
})

// Convert amount when withdraw amount changes (debounced)
let convertTimeout: ReturnType<typeof setTimeout> | null = null
watch(withdrawAmount, (val) => {
  if (convertTimeout) clearTimeout(convertTimeout)
  if (!val || Number(val) <= 0) {
    creditedAmount.value = ''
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
  try {
    const result = await withdrawApi.getAvailableAmount(selectedAccountId.value)
    availableAmount.value = result.availableAmount ?? 0
    walletCurrency.value = selectedAccount.value?.currency || 'USD'
  }
  catch {
    availableAmount.value = 0
    walletCurrency.value = selectedAccount.value?.currency || 'USD'
    errors.value.account = t('common.errorLoadFailed')
  }
}

async function fetchWithdrawPaymentSystems() {
  if (!selectedAccountId.value) return
  loadingPaymentSystems.value = true
  try {
    const WITHDRAW_ALLOWED_IDS = [130, 132, 8, 9, 133, 139]
    const systems = await withdrawApi.getPaymentSystemsByAccount(selectedAccountId.value)
    withdrawPaymentSystems.value = systems.filter(s => WITHDRAW_ALLOWED_IDS.includes(s.id))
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
    creditedAmount.value = withdrawAmount.value
    errors.value.amount = t('common.errorLoadFailed')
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
  if (minWithdrawAmount.value > 0 && amount < minWithdrawAmount.value) {
    errors.value.amount = t('withdraw.minAmountError', { amount: minWithdrawAmount.value.toFixed(2), currency: walletCurrency.value })
    return false
  }
  if (availableAmount.value > 0 && amount > availableAmount.value) {
    errors.value.amount = t('withdraw.maxAmountError', { amount: availableAmount.value.toFixed(2), currency: walletCurrency.value })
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
      body: {
        account: selectedAccountId.value,
        paymentSystemId: selectedPaymentSystem.value.id,
        paymentSystemName: selectedPaymentSystem.value.displayName,
        amount: withdrawAmount.value,
        paymentDetailsId: selectedPaymentDetail.value?.id || '',
        token: accessToken.value,
      },
      signal: controller.signal,
    })

    if (result.error) {
      submitError.value = result.error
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

function selectPaymentSystem(ps: WithdrawPaymentSystem) {
  if (!selectedAccountId.value) {
    showAccountAlert.value = true
    return
  }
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

// Withdraw type display label for review
const withdrawTypeLabel = computed(() => {
  return selectedPaymentSystem.value?.displayName || ''
})

// Payout currency (what the user receives)
const payoutCurrency = computed(() => {
  return selectedPaymentSystem.value?.currencies?.[0] || selectedAccount.value?.currency || 'USD'
})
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
      <div class="w-full md:w-[764px] mx-4 md:mx-0 rounded-[24px] border border-[#002F35] bg-[rgba(0,71,80,0.2)]">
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
                    class="flex h-10 w-full items-center justify-between rounded-[12px] border bg-[#092a30] px-4 text-left text-sm transition-all"
                    :class="showAccountDropdown || selectedAccountId
                      ? 'border-[#A3E5D9]'
                      : 'border-[#002F35]'"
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
                      class="absolute z-20 mt-1 w-full rounded-[12px] border border-[#002F35] bg-[#092A30] py-1 shadow-xl"
                    >
                      <button
                        v-for="acc in withdrawableAccounts"
                        :key="acc.loginSid || acc.login || ''"
                        class="flex w-full items-center justify-between px-4 py-3 text-left text-sm transition-colors hover:bg-white/5"
                        :class="selectedAccountId === (acc.loginSid || acc.login) ? 'text-cnx-primary-light' : 'text-white'"
                        @click="selectAccount(acc.loginSid || acc.login || '')"
                      >
                        <span>{{ acc.login }} - {{ acc.type?.title || 'Standard' }} ({{ acc.currency || 'USD' }})</span>
                        <span class="text-white/50">${{ (acc.balance || 0).toLocaleString() }}</span>
                      </button>
                      <div v-if="withdrawableAccounts.length === 0" class="px-4 py-3 text-sm text-white/40">
                        {{ t('common.noAccountsAvailable') }}
                      </div>
                    </div>
                  </Transition>
                </div>
                <p v-if="errors.account" class="mt-1 text-xs text-cnx-error">{{ errors.account }}</p>
              </div>

              <!-- Withdraw With (Payment Systems from API) -->
              <div>
                <label class="mb-2 block text-sm font-normal text-white">
                  {{ t('withdraw.withdrawWith') }}
                </label>

                <div v-if="loadingPaymentSystems" class="py-4 text-center text-sm text-white/40">
                  {{ t('withdraw.loadingPaymentSystems') || 'Loading...' }}
                </div>

                <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
                  <button
                    v-for="ps in withdrawPaymentSystems"
                    :key="ps.id"
                    class="flex w-full items-center gap-2 rounded-[16px] border bg-[#092A30] p-4 text-left transition-all"
                    :class="[
                      selectedPaymentSystem?.id === ps.id
                        ? 'border-cnx-primary-light'
                        : errors.withdrawType
                          ? 'border-cnx-error'
                          : 'border-[#002F35] hover:border-white/30'
                    ]"
                    @click="selectPaymentSystem(ps)"
                  >
                    <div class="flex shrink-0 items-center rounded-full bg-white/10 p-1">
                      <div class="flex items-center justify-center rounded-full bg-white/10 p-1.5">
                        <img
                          v-if="ps.logo"
                          :src="ps.logo"
                          :alt="ps.displayName"
                          class="size-5 object-contain"
                        >
                        <img v-else :src="iconCoinDollar" alt="" class="size-5" />
                      </div>
                    </div>
                    <div class="flex-1 min-w-0">
                      <p class="text-sm font-semibold text-white truncate">{{ ps.displayName }}</p>
                      <p v-if="ps.description" class="text-xs text-[#9FA6B4] truncate">{{ ps.description }}</p>
                    </div>
                    <div
                      class="flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors"
                      :class="selectedPaymentSystem?.id === ps.id ? 'border-cnx-primary-light bg-cnx-primary-light' : 'border-cnx-primary-light'"
                    >
                      <Check v-if="selectedPaymentSystem?.id === ps.id" class="size-3 text-cnx-dark" :stroke-width="3" />
                    </div>
                  </button>
                </div>

                <div v-if="!loadingPaymentSystems && withdrawPaymentSystems.length === 0 && selectedAccountId" class="py-4 text-center text-sm text-white/40">
                  {{ t('withdraw.noPaymentSystems') }}
                </div>
                <p v-if="errors.withdrawType" class="mt-1 text-xs text-cnx-error">{{ errors.withdrawType }}</p>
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
                      class="flex h-10 w-full items-center justify-between rounded-[12px] border bg-[#092a30] px-4 text-left text-sm transition-all"
                      :class="showPaymentDetailDropdown || selectedPaymentDetail
                        ? 'border-[#A3E5D9]'
                        : 'border-[#002F35]'"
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
                        class="absolute z-20 mt-1 w-full rounded-[12px] border border-[#002F35] bg-[#092A30] py-1 shadow-xl"
                      >
                        <button
                          v-for="pd in matchedPaymentDetails"
                          :key="pd.id"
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
            <div class="flex justify-end border-t border-[#002F35] p-4 md:p-6">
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
                    class="relative flex h-10 items-center rounded-[12px] border bg-[#092a30] px-4 transition-colors"
                    :class="withdrawAmount && Number(withdrawAmount) > 0 ? 'border-[#A3E5D9]' : 'border-[#002F35]'"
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
                    <p>{{ t('withdraw.minAmount', { amount: (minWithdrawAmount ?? 0).toFixed(2), currency: walletCurrency }) }}</p>
                  </div>
                </div>

                <!-- Credited Amount -->
                <div class="flex-1">
                  <label class="mb-1 block text-sm font-normal text-white">
                    {{ t('withdraw.creditedAmount') }}
                  </label>
                  <div
                    class="relative flex h-10 items-center rounded-[12px] border bg-[#092a30] px-4 transition-colors"
                    :class="creditedAmount && Number(creditedAmount) > 0 ? 'border-[#A3E5D9]' : 'border-[#002F35]'"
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
            <div class="flex flex-col-reverse md:flex-row md:justify-between gap-3 border-t border-[#002F35] p-4 md:p-6">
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
            <div class="flex flex-col-reverse md:flex-row md:justify-between gap-3 border-t border-[#002F35] p-4 md:p-6">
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
              <div class="flex justify-center border-t border-[#002F35] pt-6">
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
          <div class="mx-4 w-full max-w-[420px] rounded-[24px] border border-[#002F35] bg-[#0D2C32] px-6 pt-6 pb-6 text-center">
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
