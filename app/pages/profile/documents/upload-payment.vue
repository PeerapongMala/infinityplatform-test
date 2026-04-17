<script setup lang="ts">
import { Check, ChevronDown, ChevronRight, Plus, X, CircleCheck, CircleX } from 'lucide-vue-next'
import iconCoinDollar from '~/assets/images/icon-coin-dollar.svg'
import iconCrypto from '~/assets/images/icon-crypto.png'
import iconBep20 from '~/assets/images/icon-bep20.png'
import iconTrc20 from '~/assets/images/icon-trc20.png'
import paymentExampleSelfie from '~/assets/images/payment-example-selfie.png'
import paymentExampleWallet from '~/assets/images/payment-example-wallet.png'
import type { PaymentDetailConfig } from '~/types/api/payment-details'

definePageMeta({ layout: 'default', middleware: 'auth' })

const { t } = useI18n()
const router = useRouter()
const { authFetch } = useAuthFetch()

// ============================================
// State
// ============================================

const paymentMethod = ref<'bank' | 'crypto'>('bank')
const submitting = ref(false)
const showSuccess = ref(false)
const showError = ref(false)
const configs = ref<PaymentDetailConfig[]>([])

// PSP data from API (auto-grouped, no UI selection needed)
interface PspInfo {
  id: number
  displayName: string
  paymentDetailsConfigId: number
}
const allPsps = ref<PspInfo[]>([])

// Bank Transfer fields
const bankName = ref('')
const showBankDropdown = ref(false)
const accountNumber = ref('')
const accountHolderName = ref('')

// Crypto fields
const selectedChain = ref<'BEP20' | 'TRC20' | ''>('')
const cryptoName = ref('')
const cryptoAddress = ref('')

// File upload
interface UploadFile {
  id: string
  file: File
  name: string
  size: string
  status: 'uploaded' | 'uploading' | 'failed'
}
const files = ref<UploadFile[]>([])
const dragOver = ref(false)
const fileSizeError = ref('')
const submitError = ref('')
const initError = ref('')
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

// Bank list with codes matching 24hpay config (configId: 28)
const bankList = [
  { code: 'BBL', label: 'Bangkok Bank' },
  { code: 'KBANK', label: 'Kasikorn Bank' },
  { code: 'KTB', label: 'Krungthai Bank' },
  { code: 'SCB', label: 'Siam Commercial Bank' },
  { code: 'BAY', label: 'Bank Of Ayudhya' },
  { code: 'TTB', label: 'TmbThanachart Bank' },
  { code: 'GSB', label: 'Government Saving Bank' },
  { code: 'UOB', label: 'United Overseas Bank' },
  { code: 'CIMB', label: 'CIMB Thai Bank' },
  { code: 'SCBT', label: 'Standard Chartered (Thai) Bank' },
  { code: 'HSBC', label: 'Hongkong and Shanghai Banking Corporation' },
  { code: 'GHB', label: 'Government Housing' },
  { code: 'BAAC', label: 'Bank for Agriculture and Agricultural Cooperatives' },
  { code: 'IBANK', label: 'Islamic Bank of Thailand' },
  { code: 'TISCO', label: 'Tisco Bank' },
  { code: 'KKP', label: 'Kiatnakin Bank' },
  { code: 'ICBC', label: 'Industrial and Commercial Bank of China' },
  { code: 'TCRB', label: 'Thai Credit Retail Bank' },
  { code: 'LHBANK', label: 'Land and Houses Bank' },
]

// Selected bank code (e.g., "BBL")
const selectedBankCode = ref('')

// ============================================
// Computed
// ============================================

// Auto-group PSPs: bank vs crypto
const bankConfigIds = computed(() => {
  const ids = new Set<number>()
  for (const psp of allPsps.value) {
    const name = psp.displayName.toLowerCase()
    // Exclude D24-LATAM and crypto PSPs
    if (name.includes('d24') || name.includes('usdt') || name.includes('crypto') || name.includes('alphapo') || name.includes('m2p')) continue
    ids.add(psp.paymentDetailsConfigId)
  }
  return [...ids]
})

const cryptoConfigIds = computed(() => {
  const ids = new Set<number>()
  for (const psp of allPsps.value) {
    const name = psp.displayName.toLowerCase()
    if (name.includes('usdt') || name.includes('crypto') || name.includes('m2p')) {
      ids.add(psp.paymentDetailsConfigId)
    }
  }
  return [...ids]
})

const canSubmit = computed(() => {
  const hasFiles = files.value.length > 0
  if (paymentMethod.value === 'bank') {
    return !!(bankName.value && accountNumber.value && accountHolderName.value && hasFiles)
  }
  if (paymentMethod.value === 'crypto') {
    return !!(selectedChain.value && cryptoName.value && cryptoAddress.value && hasFiles)
  }
  return false
})

// ============================================
// Actions
// ============================================

function selectPaymentMethod(method: 'bank' | 'crypto') {
  if (paymentMethod.value === method) return
  paymentMethod.value = method
  bankName.value = ''
  selectedBankCode.value = ''
  accountNumber.value = ''
  accountHolderName.value = ''
  selectedChain.value = ''
  cryptoName.value = ''
  cryptoAddress.value = ''
  files.value = []
}

function selectBank(bank: { code: string; label: string }) {
  bankName.value = bank.label
  selectedBankCode.value = bank.code
  showBankDropdown.value = false
}

function handleDrop(e: DragEvent) {
  dragOver.value = false
  const droppedFiles = e.dataTransfer?.files
  if (droppedFiles) addFiles(droppedFiles)
}

function handleFileInput(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files) addFiles(input.files)
  input.value = ''
}

const fileListRef = ref<HTMLElement | null>(null)

function addFiles(fileList: FileList) {
  fileSizeError.value = ''
  for (const file of Array.from(fileList)) {
    if (file.size > MAX_FILE_SIZE) {
      fileSizeError.value = t('common.fileSizeExceeded', { limit: '10' })
      continue
    }
    const id = Math.random().toString(36).slice(2)
    const size = file.size < 1024 * 1024
      ? `${(file.size / 1024).toFixed(0)} KB`
      : `${(file.size / (1024 * 1024)).toFixed(1)} MB`
    files.value.push({ id, file, name: file.name, size, status: 'uploaded' })
  }
  // Auto scroll to show uploaded files
  nextTick(() => {
    fileListRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  })
}

function removeFile(id: string) {
  files.value = files.value.filter(f => f.id !== id)
}

// Input filters — strip invalid characters on input
function filterEnglishOnly(e: Event) {
  const input = e.target as HTMLInputElement
  input.value = input.value.replace(/[^a-zA-Z\s]/g, '')
  return input.value
}

function filterNumbersOnly(e: Event) {
  const input = e.target as HTMLInputElement
  input.value = input.value.replace(/[^0-9]/g, '')
  return input.value
}

function filterAlphanumericOnly(e: Event) {
  const input = e.target as HTMLInputElement
  input.value = input.value.replace(/[^a-zA-Z0-9]/g, '')
  return input.value
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      const base64 = result.split(',')[1] || result
      resolve(base64)
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function getConfigForMethod(method: 'bank' | 'crypto') {
  return configs.value.find((c) => {
    const name = (c.paymentSystemName || '').toLowerCase()
    return method === 'bank'
      ? name.includes('bank') || name.includes('cash')
      : name.includes('crypto') || name.includes('usdt')
  })
}

// Map our form values to config field names
function getFormValues(): Record<string, string> {
  if (paymentMethod.value === 'bank') {
    return {
      bankName: bankName.value,
      accountNumber: accountNumber.value,
      accountHolderName: accountHolderName.value,
      bank_name: bankName.value,
      account_number: accountNumber.value,
      account_holder_name: accountHolderName.value,
      bank: bankName.value,
      number: accountNumber.value,
      holder: accountHolderName.value,
      name: accountHolderName.value,
    }
  }
  return {
    chain: selectedChain.value,
    cryptoName: cryptoName.value,
    cryptoAddress: cryptoAddress.value,
    crypto_name: cryptoName.value,
    crypto_address: cryptoAddress.value,
    name: cryptoName.value,
    address: cryptoAddress.value,
    wallet_address: cryptoAddress.value,
    walletAddress: cryptoAddress.value,
    network: selectedChain.value,
  }
}

// Known 24HPay configId (fallback when PSP list not loaded)
const BANK_CONFIG_ID = 28

// Dynamically build bank payment data from API config field definitions.
// Returns null if any required field can't be mapped from current form values.
async function buildBankDataFromConfig(configId: number): Promise<Array<{ key: string; value: unknown }> | null> {
  const config = configs.value.find(c => c.id === configId)
  // No config found — fall back to common bank field names so we still attempt submission
  if (!config?.fields?.length) {
    const data: Array<{ key: string; value: unknown }> = [
      { key: 'bankKey', value: selectedBankCode.value },
      { key: 'accountNumber', value: accountNumber.value },
      { key: 'accountHolderName', value: accountHolderName.value },
    ]
    if (files.value.length > 0) {
      const fileData: Array<{ name: string; file: string }> = []
      for (const f of files.value)
        fileData.push({ name: f.name, file: await fileToBase64(f.file) })
      data.push({ key: 'File', value: fileData })
    }
    return data
  }

  const data: Array<{ key: string; value: unknown }> = []
  for (const field of config.fields) {
    if (!field.name) continue
    const n = field.name.toLowerCase()
    const l = (field.label || '').toLowerCase()
    const req = field.required !== false

    // File / document upload field
    if (field.type === 'file' || n === 'file' || l.includes('document') || l.includes('upload') || l.includes('photo') || l.includes('image')) {
      if (files.value.length > 0) {
        const fileData: Array<{ name: string; file: string }> = []
        for (const f of files.value)
          fileData.push({ name: f.name, file: await fileToBase64(f.file) })
        data.push({ key: field.name, value: fileData })
      }
      else if (req) return null
      continue
    }

    let value: string | undefined
    // Bank short code (e.g., "KBANK")
    if (n === 'bankkey' || n === 'bank_key' || n === 'bankcode' || n === 'bank_code') {
      value = selectedBankCode.value
    }
    // Bank full name
    else if (n === 'bankname' || n === 'bank_name' || n === 'bank' || l === 'bank name' || l === 'bank') {
      value = bankName.value
    }
    // Account number
    else if (n === 'accountnumber' || n === 'account_number' || n === 'accountno' || n === 'account_no'
      || (n.includes('account') && (n.includes('number') || n.includes('no')))
      || (l.includes('account') && l.includes('number'))) {
      value = accountNumber.value
    }
    // Account holder name
    else if (n === 'accountholdername' || n === 'account_holder_name' || n === 'holdername' || n === 'holder_name'
      || n === 'account_name' // Paymid: "Bank Account Name"
      || n.includes('holder') || (l.includes('holder') && !l.includes('bank'))
      || (l.includes('account') && l.includes('name') && !l.includes('number'))) {
      value = accountHolderName.value
    }
    // Generic "name" (not bank name) → holder name
    else if (n === 'name' && !l.includes('bank')) {
      value = accountHolderName.value
    }
    // Generic "number" → account number
    else if (n === 'number') {
      value = accountNumber.value
    }

    if (value !== undefined) {
      data.push({ key: field.name, value })
    }
    else if (req) {
      return null // Required field can't be mapped → skip this configId
    }
  }
  return data
}

async function handleSubmit() {
  if (!canSubmit.value) return

  submitting.value = true
  submitError.value = ''
  try {
    if (paymentMethod.value === 'bank') {
      // Use dynamic configIds from PSP list; fall back to 24HPay if PSP list not loaded
      const configIds = bankConfigIds.value.length > 0 ? bankConfigIds.value : [BANK_CONFIG_ID]
      const results: Array<{ configId: number; success: boolean; error?: string }> = []

      for (const configId of configIds) {
        const data = await buildBankDataFromConfig(configId)
        if (!data) continue // Can't map required fields → skip this PSP

        try {
          await authFetch('/client-api/payment-details/upload', {
            method: 'POST',
            body: { configId, data },
          })
          results.push({ configId, success: true })
        }
        catch (err: any) {
          const errorMsg = t('documents.errorPaymentMessage')
          results.push({ configId, success: false, error: errorMsg })
        }
      }

      const successCount = results.filter(r => r.success).length
      if (successCount > 0) {
        showSuccess.value = true
      }
      else {
        showError.value = true
      }
    }
    else {
      // Crypto: use grouped configIds from PSPs
      const configIds = [...cryptoConfigIds.value]

      if (configIds.length === 0) {
        showError.value = true
        return
      }

      const results: Array<{ configId: number; success: boolean; error?: string }> = []

      for (const configId of configIds) {
        try {
          // Map chain selection to backend Network Type values
          const networkTypeValue = selectedChain.value === 'BEP20' ? 'USDT/USDC BEP20' : 'USDT TRC20'

          const data: Array<{ key: string; value: unknown }> = [
            { key: 'Full Name', value: cryptoName.value },
            { key: 'Crypto Address', value: cryptoAddress.value },
            { key: 'Network Type', value: networkTypeValue },
          ]

          // Add files as base64
          if (files.value.length > 0) {
            const fileData: Array<{ name: string; file: string }> = []
            for (const f of files.value) {
              const base64 = await fileToBase64(f.file)
              fileData.push({ name: f.name, file: base64 })
            }
            data.push({ key: 'Screenshot of Crypto Wallet', value: fileData })
          }

          await authFetch('/client-api/payment-details/upload', {
            method: 'POST',
            body: { configId, data },
          })

          results.push({ configId, success: true })
        }
        catch (err: any) {
          const errorMsg = t('documents.errorPaymentMessage')
          results.push({ configId, success: false, error: errorMsg })
        }
      }

      const successCount = results.filter(r => r.success).length

      if (successCount > 0) {
        showSuccess.value = true
      }
      else {
        showError.value = true
      }
    }
  }
  catch {
    showError.value = true
  }
  finally {
    submitting.value = false
  }
}

function handleSuccessClose() {
  showSuccess.value = false
  router.push('/profile/documents?tab=payment')
}

function handleErrorClose() {
  showError.value = false
}

function handleErrorBack() {
  showError.value = false
  router.push('/profile/documents?tab=payment')
}

// Fetch configs and PSPs on mount
onMounted(async () => {
  // Fetch payment detail configs
  // API returns { id, title, config: { fieldKey: { key, label, fieldType, required } } }
  // Normalize to { id, paymentSystemName, fields: [...] } for internal use
  try {
    type RawConfigField = { key?: string; label?: string; fieldType?: string; required?: boolean }
    type RawConfig = { id?: number | null; title?: string | null; config?: Record<string, RawConfigField> }
    const rawData = await authFetch<RawConfig[]>('/client-api/payment-details/configs')
    configs.value = rawData.map(c => ({
      id: c.id,
      paymentSystemName: c.title,
      fields: Object.entries(c.config || {}).map(([fieldKey, def]) => ({
        name: def.key || fieldKey,
        type: def.fieldType,
        label: def.label,
        required: def.required !== false,
      })),
    }))
  }
  catch {
    initError.value = t('common.errorLoadFailed')
  }

  // Fetch PSPs to know which configIds belong to bank vs crypto
  try {
    const systems = await authFetch<Array<{ id: number; displayName: string; paymentDetailsConfigId: number }>>('/client-api/payment-systems/withdrawal')
    allPsps.value = systems.map(s => ({
      id: s.id,
      displayName: s.displayName,
      paymentDetailsConfigId: s.paymentDetailsConfigId,
    }))
  }
  catch {
    if (!initError.value) initError.value = t('common.errorLoadFailed')
  }
})
</script>

<template>
  <div class="bg-gradient-to-b from-cnx-page-bg-start to-cnx-page-bg-end h-[calc(100vh-64px)] max-h-[calc(100vh-64px)] overflow-hidden">
    <!-- Page Header -->
    <div class="px-4 md:px-6 pt-4 pb-2">
      <!-- Mobile: back button + title -->
      <div class="flex md:hidden items-center gap-2 mb-1">
        <button class="text-white" @click="router.push('/profile/documents')">
          <ChevronRight class="size-5 rotate-180" />
        </button>
        <h1 class="text-lg font-semibold text-white">{{ t('documents.uploadPaymentDetails') }}</h1>
      </div>
      <!-- Desktop: breadcrumb + title -->
      <div class="mb-2 hidden md:flex items-center gap-0.5 text-xs">
        <NuxtLink to="/" class="text-[#707A8F] hover:text-white/70 transition-colors">{{ t('common.home') }}</NuxtLink>
        <ChevronRight class="size-4 text-[#707A8F]" />
        <span class="text-[#707A8F]">{{ t('common.profile') }}</span>
        <ChevronRight class="size-4 text-[#707A8F]" />
        <NuxtLink to="/profile/documents" class="text-[#707A8F] hover:text-white/70 transition-colors">{{ t('documents.breadcrumb') }}</NuxtLink>
        <ChevronRight class="size-4 text-[#707A8F]" />
        <span class="font-medium text-white">{{ t('documents.uploadPaymentBreadcrumb') }}</span>
      </div>
      <h1 class="hidden md:block text-[28px] font-semibold leading-[34px] text-white">{{ t('documents.uploadPaymentDetails') }}</h1>
    </div>

    <!-- Form Card -->
    <div class="flex justify-center px-0 md:px-6 pb-4">
      <div class="w-full md:w-[764px] max-h-[calc(100vh-64px-80px)] md:max-h-[calc(100vh-64px-100px)] flex flex-col md:rounded-[24px] border-0 md:border border-cnx-card-border bg-transparent md:bg-[rgba(0,71,80,0.2)]">

        <div class="flex flex-col gap-4 px-4 py-4 md:gap-5 md:p-5 flex-1 overflow-y-auto scrollbar-hide">
          <!-- Payment Method Selection -->
          <div class="flex flex-col gap-2">
            <label class="text-[14px] font-normal text-white leading-[18px]">{{ t('documents.paymentMethodLabel') }}</label>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6">
              <!-- Bank Transfer -->
              <button
                class="flex w-full items-center gap-2 rounded-[16px] border bg-cnx-input-bg p-3 md:p-4 text-left transition-all"
                :class="paymentMethod === 'bank' ? 'border-[#A3E5D9]' : 'border-cnx-card-border hover:border-white/30'"
                @click="selectPaymentMethod('bank')"
              >
                <div class="flex shrink-0 items-center rounded-full bg-white/10 p-1">
                  <div class="flex items-center justify-center rounded-full bg-white/10 p-1">
                    <img :src="iconCoinDollar" alt="" class="size-5" />
                  </div>
                </div>
                <p class="flex-1 min-w-0 text-[14px] font-semibold text-white">{{ t('documents.bankTransfer') }}</p>
                <div
                  class="flex size-5 shrink-0 items-center justify-center rounded-[10px] border transition-colors"
                  :class="paymentMethod === 'bank' ? 'border-cnx-primary-light bg-cnx-primary-light' : 'border-cnx-primary-light'"
                >
                  <Check v-if="paymentMethod === 'bank'" class="size-3.5 text-[#004750]" :stroke-width="3" />
                </div>
              </button>

              <!-- Cryptocurrency -->
              <button
                class="flex w-full items-center gap-2 rounded-[16px] border bg-cnx-input-bg p-3 md:p-4 text-left transition-all"
                :class="paymentMethod === 'crypto' ? 'border-[#A3E5D9]' : 'border-cnx-card-border hover:border-white/30'"
                @click="selectPaymentMethod('crypto')"
              >
                <div class="flex shrink-0 items-center rounded-full bg-white/10 p-1">
                  <div class="flex items-center justify-center rounded-full bg-white/10 p-1">
                    <img :src="iconCrypto" alt="" class="size-5" />
                  </div>
                </div>
                <p class="flex-1 min-w-0 text-[14px] font-semibold text-white">{{ t('documents.cryptocurrency') }}</p>
                <div
                  class="flex size-5 shrink-0 items-center justify-center rounded-[10px] border transition-colors"
                  :class="paymentMethod === 'crypto' ? 'border-cnx-primary-light bg-cnx-primary-light' : 'border-cnx-primary-light'"
                >
                  <Check v-if="paymentMethod === 'crypto'" class="size-3.5 text-[#004750]" :stroke-width="3" />
                </div>
              </button>
            </div>
          </div>

          <!-- Divider -->
          <div v-if="paymentMethod" class="h-px bg-[#002F35] -my-0" />

          <!-- ========================================
               Bank Transfer Form
               ======================================== -->
          <template v-if="paymentMethod === 'bank'">
            <!-- Bank Name -->
            <div class="flex flex-col gap-1">
              <label class="text-[14px] font-normal text-white leading-[18px]">{{ t('documents.bankName') }}</label>
              <div class="relative">
                <button
                  class="flex h-[40px] w-full items-center justify-between rounded-[12px] border bg-cnx-input-bg px-4 text-left text-[14px] transition-all"
                  :class="showBankDropdown || bankName ? 'border-[#A3E5D9]' : 'border-cnx-card-border'"
                  @click="showBankDropdown = !showBankDropdown"
                >
                  <span :class="bankName ? 'text-white' : 'text-white/50'">{{ bankName || t('documents.selectBankName') }}</span>
                  <ChevronDown class="size-4 text-white/50 transition-transform" :class="{ 'rotate-180': showBankDropdown }" />
                </button>
                <Transition
                  enter-active-class="transition-all duration-200 ease-out"
                  leave-active-class="transition-all duration-150 ease-in"
                  enter-from-class="opacity-0 -translate-y-1" enter-to-class="opacity-100 translate-y-0"
                  leave-from-class="opacity-100 translate-y-0" leave-to-class="opacity-0 -translate-y-1"
                >
                  <div v-if="showBankDropdown" class="absolute z-20 mt-1 w-full rounded-[12px] border border-cnx-card-border bg-cnx-input-bg py-1 shadow-xl max-h-60 overflow-auto">
                    <button
                      v-for="bank in bankList" :key="bank.code"
                      class="flex w-full px-4 py-2.5 text-left text-[14px] transition-colors hover:bg-white/5"
                      :class="selectedBankCode === bank.code ? 'text-cnx-primary-light' : 'text-white'"
                      @click="selectBank(bank)"
                    >
                      {{ bank.label }}
                    </button>
                  </div>
                </Transition>
              </div>
            </div>

            <!-- Account Number + Account Holder Name -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
              <div class="flex flex-col gap-1">
                <label class="text-[14px] font-normal text-white leading-[18px]">{{ t('documents.accountNumber') }}</label>
                <input
                  v-model="accountNumber"
                  type="text"
                  inputmode="numeric"
                  :placeholder="t('documents.accountNumberPlaceholder')"
                  class="h-[40px] w-full rounded-[12px] border bg-cnx-input-bg px-4 text-[14px] text-white placeholder:text-white/50 outline-none transition-colors"
                  :class="accountNumber ? 'border-[#A3E5D9]' : 'border-cnx-card-border'"
                  @input="accountNumber = filterNumbersOnly($event)"
                />
              </div>
              <div class="flex flex-col gap-1">
                <label class="text-[14px] font-normal text-white leading-[18px]">{{ t('documents.accountHolderName') }}</label>
                <input
                  v-model="accountHolderName"
                  type="text"
                  :placeholder="t('documents.accountHolderNamePlaceholder')"
                  class="h-[40px] w-full rounded-[12px] border bg-cnx-input-bg px-4 text-[14px] text-white placeholder:text-white/50 outline-none transition-colors"
                  :class="accountHolderName ? 'border-[#A3E5D9]' : 'border-cnx-card-border'"
                  @input="accountHolderName = filterEnglishOnly($event)"
                />
              </div>
            </div>

            <!-- Bank Account Document Upload -->
            <div class="flex flex-col gap-1">
              <label class="text-[14px] font-normal text-white leading-[18px]">{{ t('documents.bankAccountDocument') }}</label>
              <div
                class="flex flex-col items-center justify-center gap-2 md:gap-3 rounded-[10px] border border-cnx-card-border bg-cnx-input-bg p-3 md:p-4 transition-colors"
                :class="{ 'border-[#A3E5D9]': dragOver }"
                @dragover.prevent="dragOver = true"
                @dragleave="dragOver = false"
                @drop.prevent="handleDrop"
              >
                <div class="text-center text-[14px] text-white/50 leading-[18px]">
                  <p>{{ t('documents.dragDropFile') }}</p>
                  <p>{{ t('documents.fileLimit') }}</p>
                </div>
                <label class="flex h-[40px] cursor-pointer items-center gap-2 rounded-[12px] border border-[#A3E5D9] px-4 text-[14px] font-semibold text-white transition-all hover:bg-white/5">
                  <Plus class="size-5" />
                  {{ t('documents.uploadFile') }}
                  <input type="file" accept="image/jpeg,image/png" class="hidden" @change="handleFileInput" />
                </label>
              </div>
            </div>

            <!-- File Size Error -->
            <p v-if="fileSizeError" class="text-xs text-[#FF4E45]">{{ fileSizeError }}</p>

            <!-- Uploaded Files -->
            <div v-if="files.length > 0" ref="fileListRef" class="flex flex-col gap-2">
              <div v-for="f in files" :key="f.id" class="flex items-center gap-3 rounded-[12px] border border-cnx-card-border bg-cnx-input-bg px-3 py-2 md:px-4 md:py-3">
                <div class="flex size-8 shrink-0 items-center justify-center rounded-md bg-[#1a2a30]">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" class="text-[#998442]">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="1.5" />
                    <path d="M14 2v6h6" stroke="currentColor" stroke-width="1.5" />
                  </svg>
                </div>
                <div class="flex flex-1 flex-col min-w-0">
                  <p class="text-xs font-medium text-white truncate">{{ f.name }}</p>
                  <div class="flex items-center gap-1">
                    <span class="text-[10px] font-medium text-[#35BEAD]">{{ t('documents.uploaded') }}</span>
                    <span class="text-[10px] text-[#35BEAD]">&bull;</span>
                    <span class="text-[10px] text-[#F1F2F4]">{{ f.size }}</span>
                  </div>
                </div>
                <button class="shrink-0 text-white/40 hover:text-white transition-colors" @click="removeFile(f.id)">
                  <X class="size-5" />
                </button>
              </div>
            </div>
          </template>

          <!-- ========================================
               Cryptocurrency Form
               ======================================== -->
          <template v-if="paymentMethod === 'crypto'">
            <!-- Info Box -->
            <div class="rounded-[12px] border border-cnx-card-border bg-cnx-input-bg p-4">
              <p class="mb-2 text-sm font-semibold text-white">{{ t('documents.cryptoInfoTitle') }}</p>
              <p class="mb-3 text-xs text-white/60 leading-5">{{ t('documents.cryptoInfoNote') }}</p>
              <ol class="flex flex-col gap-1 text-xs text-white/60 leading-5">
                <li>{{ t('documents.cryptoInfoStep1') }}</li>
                <li>{{ t('documents.cryptoInfoStep2') }}</li>
                <li>{{ t('documents.cryptoInfoStep3') }}</li>
              </ol>
            </div>

            <!-- Example Images -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
              <div class="aspect-[637/364] rounded-[12px] overflow-hidden">
                <img :src="paymentExampleSelfie" alt="Example: Selfie holding wallet" class="w-full h-full object-cover" />
              </div>
              <div class="aspect-[637/364] rounded-[12px] overflow-hidden">
                <img :src="paymentExampleWallet" alt="Example: Wallet screenshot" class="w-full h-full object-cover" />
              </div>
            </div>

            <!-- Chain Selection -->
            <div>
              <div class="flex flex-col md:flex-row md:items-center gap-1 md:gap-2 mb-2">
                <label class="text-[14px] font-normal text-white leading-[18px]">{{ t('documents.chain') }}</label>
                <span class="text-[10px] md:text-xs text-white/40">{{ t('documents.chainHint') }}</span>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6">
                <!-- BEP20 -->
                <button
                  class="flex w-full items-start gap-2 rounded-[16px] border bg-cnx-input-bg p-3 md:p-4 text-left transition-all"
                  :class="selectedChain === 'BEP20' ? 'border-[#A3E5D9]' : 'border-cnx-card-border hover:border-white/30'"
                  @click="selectedChain = selectedChain === 'BEP20' ? '' : 'BEP20'"
                >
                  <div class="flex shrink-0 items-center rounded-full bg-white/10 p-1">
                    <div class="flex items-center justify-center rounded-full bg-white/10 p-1">
                      <img :src="iconBep20" alt="BEP20" class="size-5 object-contain" />
                    </div>
                  </div>
                  <div class="flex-1 min-w-0">
                    <p class="text-sm font-semibold text-white">{{ t('withdraw.bep20') }}</p>
                    <p class="text-xs text-[#9FA6B4]">{{ t('withdraw.bep20Desc') }}</p>
                  </div>
                  <div
                    class="flex size-5 shrink-0 items-center justify-center rounded-[10px] border transition-colors"
                    :class="selectedChain === 'BEP20' ? 'border-cnx-primary-light bg-cnx-primary-light' : 'border-cnx-primary-light'"
                  >
                    <Check v-if="selectedChain === 'BEP20'" class="size-3.5 text-[#004750]" :stroke-width="3" />
                  </div>
                </button>

                <!-- TRC20 -->
                <button
                  class="flex w-full items-start gap-2 rounded-[16px] border bg-cnx-input-bg p-3 md:p-4 text-left transition-all"
                  :class="selectedChain === 'TRC20' ? 'border-[#A3E5D9]' : 'border-cnx-card-border hover:border-white/30'"
                  @click="selectedChain = selectedChain === 'TRC20' ? '' : 'TRC20'"
                >
                  <div class="flex shrink-0 items-center rounded-full bg-white/10 p-1">
                    <div class="flex items-center justify-center rounded-full bg-white/10 p-1">
                      <img :src="iconTrc20" alt="TRC20" class="size-5 object-contain" />
                    </div>
                  </div>
                  <div class="flex-1 min-w-0">
                    <p class="text-sm font-semibold text-white">{{ t('withdraw.trc20') }}</p>
                    <p class="text-xs text-[#9FA6B4]">{{ t('withdraw.trc20Desc') }}</p>
                  </div>
                  <div
                    class="flex size-5 shrink-0 items-center justify-center rounded-[10px] border transition-colors"
                    :class="selectedChain === 'TRC20' ? 'border-cnx-primary-light bg-cnx-primary-light' : 'border-cnx-primary-light'"
                  >
                    <Check v-if="selectedChain === 'TRC20'" class="size-3.5 text-[#004750]" :stroke-width="3" />
                  </div>
                </button>
              </div>
            </div>

            <!-- Name -->
            <div class="flex flex-col gap-1">
              <label class="text-[14px] font-normal text-white leading-[18px]">{{ t('documents.cryptoName') }}</label>
              <input
                v-model="cryptoName"
                type="text"
                :placeholder="t('documents.cryptoNamePlaceholder')"
                class="h-[40px] w-full rounded-[12px] border bg-cnx-input-bg px-4 text-[14px] text-white placeholder:text-white/50 outline-none transition-colors"
                :class="cryptoName ? 'border-[#A3E5D9]' : 'border-cnx-card-border'"
                @input="cryptoName = filterEnglishOnly($event)"
              />
            </div>

            <!-- Crypto Address -->
            <div class="flex flex-col gap-1">
              <label class="text-[14px] font-normal text-white leading-[18px]">{{ t('documents.cryptoAddress') }}</label>
              <input
                v-model="cryptoAddress"
                type="text"
                :placeholder="t('documents.cryptoAddressPlaceholder')"
                class="h-[40px] w-full rounded-[12px] border bg-cnx-input-bg px-4 text-[14px] text-white placeholder:text-white/50 outline-none transition-colors"
                :class="cryptoAddress ? 'border-[#A3E5D9]' : 'border-cnx-card-border'"
                @input="cryptoAddress = filterAlphanumericOnly($event)"
              />
            </div>

            <!-- Documents Upload -->
            <div class="flex flex-col gap-1">
              <label class="text-[14px] font-normal text-white leading-[18px]">{{ t('documents.documentsLabel') }}</label>
              <div
                class="flex flex-col items-center justify-center gap-2 md:gap-3 rounded-[10px] border border-cnx-card-border bg-cnx-input-bg p-3 md:p-4 transition-colors"
                :class="{ 'border-[#A3E5D9]': dragOver }"
                @dragover.prevent="dragOver = true"
                @dragleave="dragOver = false"
                @drop.prevent="handleDrop"
              >
                <div class="text-center text-[14px] text-white/50 leading-[18px]">
                  <p>{{ t('documents.dragDropFile') }}</p>
                  <p>{{ t('documents.fileLimit') }}</p>
                </div>
                <label class="flex h-[40px] cursor-pointer items-center gap-2 rounded-[12px] border border-[#A3E5D9] px-4 text-[14px] font-semibold text-white transition-all hover:bg-white/5">
                  <Plus class="size-5" />
                  {{ t('documents.uploadFile') }}
                  <input type="file" accept="image/jpeg,image/png" class="hidden" @change="handleFileInput" />
                </label>
              </div>
            </div>

            <!-- File Size Error (crypto) -->
            <p v-if="fileSizeError" class="text-xs text-[#FF4E45]">{{ fileSizeError }}</p>

            <!-- Uploaded Files -->
            <div v-if="files.length > 0" ref="fileListRef" class="flex flex-col gap-2">
              <div v-for="f in files" :key="f.id" class="flex items-center gap-3 rounded-[16px] border border-cnx-card-border bg-cnx-input-bg p-4">
                <div class="flex size-9 shrink-0 items-center justify-center rounded-md bg-[#1a2a30]">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" class="text-[#998442]">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="1.5" />
                    <path d="M14 2v6h6" stroke="currentColor" stroke-width="1.5" />
                  </svg>
                </div>
                <div class="flex flex-1 flex-col min-w-0">
                  <p class="text-xs font-medium text-white truncate">{{ f.name }}</p>
                  <div class="flex items-center gap-1">
                    <span class="text-[10px] font-medium text-[#35BEAD]">{{ t('documents.uploaded') }}</span>
                    <span class="text-[10px] text-[#35BEAD]">&bull;</span>
                    <span class="text-[10px] text-[#F1F2F4]">{{ f.size }}</span>
                  </div>
                </div>
                <button class="shrink-0 text-white/40 hover:text-white transition-colors" @click="removeFile(f.id)">
                  <X class="size-5" />
                </button>
              </div>
            </div>
          </template>

        </div>

        <!-- Buttons -->
        <p v-if="initError" class="px-4 pt-2 text-center text-sm text-cnx-error">{{ initError }}</p>
        <p v-if="submitError" class="px-4 pt-2 text-center text-sm text-cnx-error">{{ submitError }}</p>
        <div v-if="paymentMethod" class="flex shrink-0 flex-col md:flex-row items-center justify-between gap-3 md:gap-0 border-t border-cnx-card-border px-4 py-3 md:px-5 md:py-4">
          <!-- Mobile: Submit first, Back second -->
          <!-- Desktop: Back left, Submit right -->
          <button
            class="hidden md:inline-flex h-[40px] w-[210px] items-center justify-center rounded-[12px] border border-[#A3E5D9] text-[14px] font-semibold leading-[16px] text-white transition-all hover:bg-white/5"
            @click="router.push('/profile/documents')"
          >
            {{ t('common.back') }}
          </button>
          <button
            class="relative flex h-[48px] md:h-[40px] w-full md:w-[210px] items-center justify-center overflow-hidden rounded-[12px] text-[14px] font-semibold leading-[16px] text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:pointer-events-none"
            :disabled="!canSubmit || submitting"
            @click="handleSubmit"
          >
            <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
            <span class="relative">{{ submitting ? '...' : t('common.submit') }}</span>
          </button>
          <button
            class="inline-flex md:hidden h-[48px] w-full items-center justify-center rounded-[12px] border border-[#A3E5D9] text-[14px] font-semibold leading-[16px] text-white transition-all hover:bg-white/5"
            @click="router.push('/profile/documents')"
          >
            {{ t('common.back') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Success Modal -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition-all duration-300 ease-out"
        leave-active-class="transition-all duration-200 ease-in"
        enter-from-class="opacity-0" enter-to-class="opacity-100"
        leave-from-class="opacity-100" leave-to-class="opacity-0"
      >
        <div v-if="showSuccess" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" @click.self="handleSuccessClose">
          <div class="mx-4 w-full max-w-[480px] rounded-[24px] border border-cnx-card-border bg-[#0D2C32] px-6 pt-6 pb-6 text-center">
            <div class="mx-auto mb-4 flex size-14 items-center justify-center">
              <CircleCheck class="size-10 text-[#A3E5D9]" :stroke-width="1.5" />
            </div>
            <h3 class="mb-2 text-lg font-semibold text-white">{{ t('documents.successPaymentTitle') }}</h3>
            <p class="text-sm text-white/60">{{ t('documents.successPaymentMessage') }}</p>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Error Modal -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition-all duration-300 ease-out"
        leave-active-class="transition-all duration-200 ease-in"
        enter-from-class="opacity-0" enter-to-class="opacity-100"
        leave-from-class="opacity-100" leave-to-class="opacity-0"
      >
        <div v-if="showError" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" @click.self="handleErrorClose">
          <div class="mx-4 w-full max-w-[480px] rounded-[24px] border border-cnx-card-border bg-[#0D2C32] px-6 pt-6 pb-6 text-center">
            <div class="mx-auto mb-4 flex size-14 items-center justify-center">
              <CircleX class="size-10 text-[#FF4E45]" :stroke-width="1.5" />
            </div>
            <h3 class="mb-2 text-lg font-semibold text-white">{{ t('documents.errorPaymentTitle') }}</h3>
            <p class="mb-6 text-sm text-white/60">{{ t('documents.errorPaymentMessage') }}</p>
            <div class="flex flex-col gap-3">
              <button
                class="relative flex h-[48px] md:h-[40px] w-full items-center justify-center overflow-hidden rounded-[12px] text-[14px] font-semibold leading-[16px] text-white transition-all hover:brightness-110"
                @click="handleErrorClose"
              >
                <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
                <span class="relative">{{ t('documents.tryAgain') }}</span>
              </button>
              <button
                class="flex h-[48px] md:h-[40px] w-full items-center justify-center rounded-[12px] border border-[#A3E5D9] text-[14px] font-semibold leading-[16px] text-white transition-all hover:bg-white/5"
                @click="handleErrorBack"
              >
                {{ t('documents.backToPaymentDetails') }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
