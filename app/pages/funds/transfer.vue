<script setup lang="ts">
import { Check, ChevronDown, ChevronRight, CircleCheck } from 'lucide-vue-next'
import type { TransferCheckResponse } from '~/types/api/transfer'
import { createTransferApi } from '~/services/api/transfer'

definePageMeta({ layout: 'default', middleware: 'auth' })

const { t } = useI18n()
const router = useRouter()
const { authFetch } = useAuthFetch()
const transferApi = createTransferApi(authFetch)

// ============================================
// Account Data
// ============================================

const { accounts, fetchAccounts } = useAccount()
const route = useRoute()

onMounted(async () => {
  if (accounts.value.length === 0) {
    await fetchAccounts()
  }
  // Auto-select from account from Account Summary page
  const loginSid = route.query.loginSid as string
  if (loginSid) {
    const matchedAccount = transferableAccounts.value.find(
      a => a.loginSid === loginSid || a.login === loginSid
    )
    if (matchedAccount) {
      fromAccountId.value = matchedAccount.loginSid || matchedAccount.login || loginSid
    }
  }
})

// Only live accounts can transfer
const transferableAccounts = computed(() =>
  accounts.value.filter(a => a.type?.category === 'live')
)

// ============================================
// Wizard State
// ============================================

const step = ref(1)
const showSuccess = ref(false)
const submitting = ref(false)
const submitError = ref('')

// Step 1 fields
const fromAccountId = ref('')
const toAccountId = ref('')

// Step 2 fields
const transferAmount = ref('')

// Transfer preview data
const transferPreview = ref<TransferCheckResponse | null>(null)
const loadingPreview = ref(false)

// ============================================
// Validation errors
// ============================================

const errors = ref({
  fromAccount: '',
  toAccount: '',
  amount: '',
})

// ============================================
// Computed
// ============================================

const fromAccount = computed(() => {
  return transferableAccounts.value.find(
    a => a.loginSid === fromAccountId.value || a.login === fromAccountId.value
  )
})

const toAccount = computed(() => {
  return transferableAccounts.value.find(
    a => a.loginSid === toAccountId.value || a.login === toAccountId.value
  )
})

function accountLabel(acc: typeof transferableAccounts.value[0] | undefined): string {
  if (!acc) return ''
  return `${acc.type?.title || 'Standard'} | ${acc.login} | ${(acc.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })} ${acc.currency || 'USD'}`
}

// Filter destination accounts (exclude selected source)
const toAccountOptions = computed(() => {
  return transferableAccounts.value.filter(
    a => (a.loginSid || a.login) !== fromAccountId.value
  )
})

// Step 1 complete check
const step1Complete = computed(() => {
  return !!(fromAccountId.value && toAccountId.value && fromAccountId.value !== toAccountId.value)
})

// Step 2 complete check
const step2Complete = computed(() => {
  return !!(transferAmount.value && Number(transferAmount.value) > 0)
})

// ============================================
// Stepper config
// ============================================

const steps = computed(() => [
  { number: 1, title: t('transfer.step1Title'), desc: t('transfer.step1Desc') },
  { number: 2, title: t('transfer.step2Title'), desc: t('transfer.step2Desc') },
  { number: 3, title: t('transfer.step3Title'), desc: t('transfer.step3Desc') },
])

// ============================================
// Dropdowns
// ============================================

const showFromDropdown = ref(false)
const showToDropdown = ref(false)

function selectFromAccount(loginSid: string) {
  fromAccountId.value = loginSid
  showFromDropdown.value = false
  errors.value.fromAccount = ''
  // Reset destination if same
  if (toAccountId.value === loginSid) {
    toAccountId.value = ''
  }
}

function selectToAccount(loginSid: string) {
  toAccountId.value = loginSid
  showToDropdown.value = false
  errors.value.toAccount = ''
}

// ============================================
// Step Navigation
// ============================================

function validateStep1(): boolean {
  errors.value = { fromAccount: '', toAccount: '', amount: '' }
  let valid = true

  if (!fromAccountId.value) {
    errors.value.fromAccount = t('transfer.selectFromError')
    valid = false
  }
  if (!toAccountId.value) {
    errors.value.toAccount = t('transfer.selectToError')
    valid = false
  }
  if (fromAccountId.value && toAccountId.value && fromAccountId.value === toAccountId.value) {
    errors.value.toAccount = t('transfer.sameAccountError')
    valid = false
  }

  return valid
}

function validateStep2(): boolean {
  errors.value.amount = ''
  const amount = Number(transferAmount.value)
  if (!transferAmount.value || amount <= 0) {
    errors.value.amount = t('transfer.amountRequired')
    return false
  }
  if (isNaN(amount)) {
    errors.value.amount = t('transfer.amountInvalid')
    return false
  }
  // Check insufficient balance
  const balance = fromAccount.value?.balance || 0
  if (amount > balance) {
    errors.value.amount = t('transfer.insufficientBalance', {
      amount: balance.toFixed(2),
      currency: fromAccount.value?.currency || 'USD',
    })
    return false
  }
  return true
}

async function goNext() {
  if (step.value === 1 && validateStep1()) {
    step.value = 2
  }
  else if (step.value === 2 && validateStep2()) {
    // Call transfer check/preview before showing confirmation
    await fetchTransferPreview()
    step.value = 3
  }
}

async function fetchTransferPreview() {
  if (!fromAccountId.value || !toAccountId.value || !transferAmount.value) return

  loadingPreview.value = true
  try {
    const result = await transferApi.checkTransfer({
      fromLoginSid: fromAccountId.value,
      toLoginSid: toAccountId.value,
      amount: transferAmount.value,
    })
    transferPreview.value = result
  }
  catch (err: unknown) {
    transferPreview.value = null
    const data = (err as Record<string, any>)?.data
    if (data?.errors?.children) {
      const children = data.errors.children
      for (const field in children) {
        if (children[field]?.errors?.[0]) {
          submitError.value = children[field].errors[0]
          return
        }
      }
    }
    if (Array.isArray(data?.errors) && data.errors[0]) {
      submitError.value = data.errors[0]
      return
    }
    submitError.value = data?.message || t('transfer.previewError')
  }
  finally {
    loadingPreview.value = false
  }
}

function goBack() {
  if (step.value > 1) {
    step.value -= 1
  }
}

async function handleConfirm() {
  if (!fromAccount.value || !toAccount.value) return

  submitting.value = true
  submitError.value = ''

  try {
    // FXBO spec: { fromLoginSid, toLoginSid, amount }
    const result = await transferApi.submitTransfer({
      fromLoginSid: fromAccountId.value,
      toLoginSid: toAccountId.value,
      amount: Number(transferAmount.value),
    })
    showSuccess.value = true
    // Refresh account balances after successful transfer
    await fetchAccounts()
  }
  catch (err: unknown) {
    const data = (err as Record<string, any>)?.data
    // Parse Symfony field errors from FXBO backend
    if (data?.errors?.children) {
      const children = data.errors.children
      for (const field in children) {
        if (children[field]?.errors?.[0]) {
          submitError.value = children[field].errors[0]
          return
        }
      }
    }
    if (Array.isArray(data?.errors) && data.errors[0]) {
      submitError.value = data.errors[0]
      return
    }
    submitError.value = data?.message || t('transfer.submitErrorDetail')
  }
  finally {
    submitting.value = false
  }
}

function goToHistory() {
  router.push('/funds/history')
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

function handleDone() {
  showSuccess.value = false
  step.value = 1
  fromAccountId.value = ''
  toAccountId.value = ''
  transferAmount.value = ''
  transferPreview.value = null
}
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
        <span class="font-semibold text-white">{{ t('transfer.breadcrumb') }}</span>
      </div>
      <!-- Title -->
      <h1 class="text-xl md:text-[28px] font-semibold md:leading-[34px] text-white">{{ t('transfer.heading') }}</h1>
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
          <!-- Dot -->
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
          <!-- Label -->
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
              <!-- Transfer From -->
              <div>
                <label class="mb-1 block text-sm font-normal text-white">
                  {{ t('transfer.transferFrom') }}
                </label>
                <div class="relative">
                  <button
                    class="flex h-10 w-full items-center justify-between rounded-[12px] border bg-cnx-input-bg px-4 text-left text-sm transition-all"
                    :class="showFromDropdown || fromAccountId
                      ? 'border-[#A3E5D9]'
                      : 'border-cnx-card-border'"
                    @click="showFromDropdown = !showFromDropdown"
                  >
                    <span :class="fromAccountId ? 'text-white' : 'text-white/50'">
                      {{ fromAccountId ? accountLabel(fromAccount) : t('transfer.selectAccount') }}
                    </span>
                    <ChevronDown
                      class="size-4 text-white/50 transition-transform"
                      :class="{ 'rotate-180': showFromDropdown }"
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
                      v-if="showFromDropdown"
                      class="absolute z-20 mt-1 w-full rounded-[12px] border border-cnx-card-border bg-cnx-input-bg py-1 shadow-xl"
                    >
                      <button
                        v-for="acc in transferableAccounts"
                        :key="acc.loginSid || acc.login || ''"
                        class="flex w-full items-center justify-between px-4 py-3 text-left text-sm transition-colors hover:bg-white/5"
                        :class="fromAccountId === (acc.loginSid || acc.login) ? 'text-cnx-primary-light' : 'text-white'"
                        @click="selectFromAccount(acc.loginSid || acc.login || '')"
                      >
                        <span>{{ accountLabel(acc) }}</span>
                      </button>
                      <div v-if="transferableAccounts.length === 0" class="px-4 py-3 text-sm text-white/40">
                        {{ t('common.noAccountsAvailable') }}
                      </div>
                    </div>
                  </Transition>
                </div>
                <p v-if="errors.fromAccount" class="mt-1 text-xs text-cnx-error">{{ errors.fromAccount }}</p>
              </div>

              <!-- Transfer To -->
              <div>
                <label class="mb-1 block text-sm font-normal text-white">
                  {{ t('transfer.transferTo') }}
                </label>
                <div class="relative">
                  <button
                    class="flex h-10 w-full items-center justify-between rounded-[12px] border bg-cnx-input-bg px-4 text-left text-sm transition-all"
                    :class="showToDropdown || toAccountId
                      ? 'border-[#A3E5D9]'
                      : 'border-cnx-card-border'"
                    @click="showToDropdown = !showToDropdown"
                  >
                    <span :class="toAccountId ? 'text-white' : 'text-white/50'">
                      {{ toAccountId ? accountLabel(toAccount) : t('transfer.selectAccount') }}
                    </span>
                    <ChevronDown
                      class="size-4 text-white/50 transition-transform"
                      :class="{ 'rotate-180': showToDropdown }"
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
                      v-if="showToDropdown"
                      class="absolute z-20 mt-1 w-full rounded-[12px] border border-cnx-card-border bg-cnx-input-bg py-1 shadow-xl"
                    >
                      <button
                        v-for="acc in toAccountOptions"
                        :key="acc.loginSid || acc.login || ''"
                        class="flex w-full items-center justify-between px-4 py-3 text-left text-sm transition-colors hover:bg-white/5"
                        :class="toAccountId === (acc.loginSid || acc.login) ? 'text-cnx-primary-light' : 'text-white'"
                        @click="selectToAccount(acc.loginSid || acc.login || '')"
                      >
                        <span>{{ accountLabel(acc) }}</span>
                      </button>
                      <div v-if="toAccountOptions.length === 0" class="px-4 py-3 text-sm text-white/40">
                        {{ t('common.noAccountsAvailable') }}
                      </div>
                    </div>
                  </Transition>
                </div>
                <p v-if="errors.toAccount" class="mt-1 text-xs text-cnx-error">{{ errors.toAccount }}</p>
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
                <span class="relative">{{ t('transfer.continue') }}</span>
              </button>
            </div>
          </div>

          <!-- ========================================
               Step 2: Transfer Details
               ======================================== -->
          <div v-else-if="step === 2" key="step2">
            <div class="p-4 md:p-6">
              <!-- Transfer Amount -->
              <div>
                <label class="mb-1 block text-sm font-normal text-white">
                  {{ t('transfer.transferAmount') }}
                </label>
                <div
                  class="relative flex h-10 items-center rounded-[12px] border bg-cnx-input-bg px-4 transition-colors"
                  :class="transferAmount && Number(transferAmount) > 0 ? 'border-[#A3E5D9]' : 'border-cnx-card-border'"
                >
                  <input
                    v-model="transferAmount"
                    type="number"
                    min="0"
                    step="any"
                    :placeholder="t('transfer.transferAmountPlaceholder')"
                    class="h-full w-full bg-transparent pr-14 text-sm text-white placeholder:text-white/50 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                  <span class="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-white/50">{{ fromAccount?.currency || 'USD' }}</span>
                </div>
                <p v-if="errors.amount" class="mt-1 text-xs text-cnx-error">{{ errors.amount }}</p>
              </div>
            </div>

            <!-- Button section -->
            <div class="flex flex-col-reverse md:flex-row md:justify-between gap-3 border-t border-cnx-card-border p-4 md:p-6">
              <button
                class="inline-flex h-10 w-full md:w-[210px] items-center justify-center rounded-[12px] border border-[#A3E5D9] text-sm font-semibold text-white transition-all hover:bg-white/5"
                @click="goBack"
              >
                {{ t('transfer.back') }}
              </button>
              <button
                class="relative flex h-10 w-full md:w-[210px] items-center justify-center overflow-hidden rounded-[12px] text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:pointer-events-none"
                :disabled="!step2Complete"
                @click="goNext"
              >
                <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
                <span class="relative">{{ t('transfer.continue') }}</span>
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
                <!-- Transfer From -->
                <div class="flex flex-col md:flex-row md:items-center justify-between gap-1">
                  <span class="text-sm text-white">{{ t('transfer.reviewTransferFrom') }}</span>
                  <span class="text-sm text-[#F1F2F4]">{{ accountLabel(fromAccount) }}</span>
                </div>

                <!-- Transfer To -->
                <div class="flex flex-col md:flex-row md:items-center justify-between gap-1">
                  <span class="text-sm text-white">{{ t('transfer.reviewTransferTo') }}</span>
                  <span class="text-sm text-[#F1F2F4]">{{ accountLabel(toAccount) }}</span>
                </div>

                <!-- Transfer Amount -->
                <div class="flex items-center justify-between">
                  <span class="text-sm text-white">{{ t('transfer.reviewTransferAmount') }}</span>
                  <span class="text-sm text-[#F1F2F4]">
                    {{ Number(transferAmount).toLocaleString(undefined, { minimumFractionDigits: 2 }) }} {{ fromAccount?.currency || 'USD' }}
                  </span>
                </div>

                <!-- Conversion Rate (from transfer check preview) -->
                <template v-if="transferPreview?.rate">
                  <div class="flex items-center justify-between">
                    <span class="text-sm text-white">{{ t('transfer.reviewRate') || 'Rate' }}</span>
                    <span class="text-sm text-[#F1F2F4]">{{ transferPreview.rate }}</span>
                  </div>
                </template>

                <!-- Calculated Amount (recipient will receive) -->
                <template v-if="transferPreview?.calculatedAmount">
                  <div class="flex items-center justify-between">
                    <span class="text-sm text-white">{{ t('transfer.reviewReceivedAmount') || 'Received Amount' }}</span>
                    <span class="text-sm text-[#F1F2F4]">
                      {{ Number(transferPreview.calculatedAmount).toFixed(2) }} {{ transferPreview.calculatedCurrency || toAccount?.currency || 'USD' }}
                    </span>
                  </div>
                </template>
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
                {{ t('transfer.back') }}
              </button>
              <button
                class="relative flex h-10 w-full md:w-[210px] items-center justify-center overflow-hidden rounded-[12px] text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-50 disabled:pointer-events-none"
                :disabled="submitting || (!transferPreview && !!submitError)"
                @click="handleConfirm"
              >
                <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
                <span class="relative">{{ submitting ? '...' : t('transfer.confirm') }}</span>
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
              class="mx-4 w-full max-w-md rounded-[24px] md:rounded-[36px] border border-cnx-card-border bg-[rgba(0,71,80,0.85)] p-6 md:p-8 text-center backdrop-blur-[17px]"
            >
              <!-- Success icon -->
              <div class="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-cnx-primary-light/20">
                <CircleCheck class="size-10 text-cnx-primary-light" />
              </div>

              <!-- Title & message -->
              <h2 class="mb-2 text-xl font-bold text-white">
                {{ t('transfer.successTitle') }}
              </h2>
              <p class="mb-8 text-sm text-white/60">
                {{ t('transfer.successMessage') }}
              </p>

              <!-- Actions -->
              <button
                class="relative mb-3 flex w-full items-center justify-center overflow-hidden rounded-[12px] py-3 text-sm font-semibold text-white transition-all hover:brightness-110"
                @click="goToHistory"
              >
                <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
                <span class="relative">{{ t('transfer.goToHistory') }}</span>
              </button>
              <button
                class="w-full py-2 text-sm text-white/60 transition-colors hover:text-white"
                @click="handleDone"
              >
                {{ t('transfer.done') }}
              </button>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
