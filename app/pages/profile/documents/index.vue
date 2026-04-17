<script setup lang="ts">
import { ChevronLeft, ChevronRight, FileSearch, Trash2, FileUp, File, X, CircleCheck } from 'lucide-vue-next'
import type { PaymentDetailDefinition } from '~/types/api/payment-details'
import { createPaymentDetailsApi } from '~/services/api/payment-details'

definePageMeta({ layout: 'default', middleware: 'auth' })

const { t } = useI18n()
const router = useRouter()
const { authFetch } = useAuthFetch()
const paymentDetailsApi = createPaymentDetailsApi(authFetch)

// ============================================
// State
// ============================================

const route = useRoute()
const activeTab = ref<'general' | 'payment'>('general')
const paymentDetails = ref<PaymentDetailDefinition[]>([])
const loadingPayment = ref(false)
const loadPaymentError = ref('')

// General documents state
const generalDocuments = ref<Array<Record<string, any>>>([])
const loadingGeneral = ref(false)
const loadGeneralError = ref('')

// Modals
const showDetailModal = ref(false)
const showDeleteModal = ref(false)
const showDeleteSuccess = ref(false)
const deleteError = ref('')
const selectedDetail = ref<PaymentDetailDefinition | null>(null)
const deletingId = ref<number | null>(null)

// Pagination - Payment Details
const paymentPage = ref(1)
const itemsPerPage = 10

const paymentTotalPages = computed(() => Math.max(1, Math.ceil(paymentDetails.value.length / itemsPerPage)))
const paginatedPayment = computed(() => {
  const start = (paymentPage.value - 1) * itemsPerPage
  return paymentDetails.value.slice(start, start + itemsPerPage)
})

// Pagination - General Documents
const generalPage = ref(1)
const generalTotalPages = computed(() => Math.max(1, Math.ceil(generalDocuments.value.length / itemsPerPage)))
const paginatedGeneral = computed(() => {
  const start = (generalPage.value - 1) * itemsPerPage
  return generalDocuments.value.slice(start, start + itemsPerPage)
})

function getVisiblePages(current: number, total: number) {
  const pages: (number | string)[] = []
  if (total <= 5) {
    for (let i = 1; i <= total; i++) pages.push(i)
  }
  else {
    for (let i = 1; i <= Math.min(5, total); i++) pages.push(i)
    if (total > 5) pages.push('...')
  }
  return pages
}

// ============================================
// Actions
// ============================================

async function fetchPaymentDetails() {
  loadingPayment.value = true
  loadPaymentError.value = ''
  try {
    const data = await paymentDetailsApi.getAll()
    paymentDetails.value = data
  }
  catch {
    paymentDetails.value = []
    loadPaymentError.value = t('common.errorLoadFailed')
  }
  finally {
    loadingPayment.value = false
  }
}

async function fetchGeneralDocuments() {
  loadingGeneral.value = true
  loadGeneralError.value = ''
  try {
    const data = await authFetch<Array<{ id: number; type: string; status: string }>>('/client-api/documents')
    generalDocuments.value = data
  }
  catch {
    generalDocuments.value = []
    loadGeneralError.value = t('common.errorLoadFailed')
  }
  finally {
    loadingGeneral.value = false
  }
}

// Loaded blob URLs for file preview in modal
const detailBlobUrls = ref<string[]>([])

async function loadFileBlobs(filePaths: string[]) {
  // Revoke old blob URLs
  detailBlobUrls.value.forEach(u => URL.revokeObjectURL(u))
  detailBlobUrls.value = []

  for (const filePath of filePaths) {
    try {
      const blob = await authFetch<Blob>(`/client-api/file?path=${encodeURIComponent(filePath)}`, {
        responseType: 'blob',
      })
      detailBlobUrls.value.push(URL.createObjectURL(blob))
    } catch {
      // Skip files that fail to load
    }
  }
}

function openDetail(item: PaymentDetailDefinition) {
  selectedDetail.value = item
  showDetailModal.value = true
  // Load file blobs after modal opens
  const { fileUrls } = parseDetailData(item)
  if (fileUrls.length > 0) {
    loadFileBlobs(fileUrls)
  } else {
    detailBlobUrls.value = []
  }
}

function openDeleteConfirm(id: number) {
  deletingId.value = id
  showDeleteModal.value = true
}

async function confirmDelete() {
  if (!deletingId.value) return
  deleteError.value = ''
  try {
    await paymentDetailsApi.delete(deletingId.value)
  }
  catch {
    deleteError.value = t('documents.deleteError')
    return
  }
  paymentDetails.value = paymentDetails.value.filter(d => d.id !== deletingId.value)
  showDeleteModal.value = false
  showDeleteSuccess.value = true
  deletingId.value = null
}

function getStatusColor(status?: string | null) {
  const s = (status || '').toLowerCase()
  if (s === 'approved') return 'bg-cnx-teal'
  if (s === 'declined' || s === 'failed') return 'bg-cnx-error'
  return 'bg-[#0BA5EC]'
}

function getStatusLabel(status?: string | null) {
  const s = (status || '').toLowerCase()
  const key = `documents.status_${s}`
  const translated = t(key)
  // If no translation found (returns key itself), show original
  return translated === key ? (status || '') : translated
}

// Parse detail data — API returns object { key: { type, label, value } }, not string[]
function parseDetailData(detail: PaymentDetailDefinition) {
  const fields: Array<{ label: string; value: string }> = []
  const fileUrls: string[] = []
  const rawData = detail.data as unknown

  // Handle object format: { fieldKey: { type, label, value } }
  if (rawData && typeof rawData === 'object' && !Array.isArray(rawData)) {
    const dataObj = rawData as Record<string, { type?: string; label?: string; value?: unknown }>
    for (const [_, entry] of Object.entries(dataObj)) {
      if (!entry || entry.value == null) continue

      if (entry.type === 'file') {
        // File entries: value is array of URL strings
        const files = Array.isArray(entry.value) ? entry.value : [entry.value]
        for (const f of files) {
          if (typeof f === 'string') fileUrls.push(f)
        }
      } else {
        // Text/choice entries: show label + value
        const val = String(entry.value)
        if (val && entry.label) {
          fields.push({ label: entry.label, value: val })
        }
      }
    }
  }

  // Fallback to description/number if no fields found
  if (fields.length === 0) {
    if (detail.description) fields.push({ label: t('documents.descriptionField'), value: detail.description })
    if (detail.number) fields.push({ label: t('documents.numberField'), value: detail.number })
  }

  return { fields, fileUrls }
}

const parsedDetail = computed(() => {
  if (!selectedDetail.value) return { fields: [], fileUrls: [] }
  return parseDetailData(selectedDetail.value)
})

const detailFields = computed(() => parsedDetail.value.fields)

onMounted(() => {
  if (route.query.tab === 'payment') {
    activeTab.value = 'payment'
  }
  fetchGeneralDocuments()
  fetchPaymentDetails()
})
</script>

<template>
  <div class="flex-1 min-h-[calc(100vh-64px)] bg-gradient-to-b from-cnx-page-bg-start to-cnx-page-bg-end pb-6">
    <!-- Page Header -->
    <div class="px-4 md:px-6 pt-5 pb-2">
      <div class="mb-2 flex items-center gap-0.5 text-xs">
        <NuxtLink to="/" class="text-[#707A8F] hover:text-white/70 transition-colors">{{ t('common.home') }}</NuxtLink>
        <ChevronRight class="size-4 text-[#707A8F]" />
        <span class="text-[#707A8F]">{{ t('common.profile') }}</span>
        <ChevronRight class="size-4 text-[#707A8F]" />
        <span class="font-medium text-white">{{ t('documents.breadcrumb') }}</span>
      </div>
      <h1 class="text-xl md:text-[28px] font-semibold md:leading-[34px] text-white">{{ t('documents.heading') }}</h1>
    </div>

    <!-- Tabs -->
    <div class="px-4 md:px-6 pt-4">
      <div class="flex gap-4 border-b border-cnx-card-border pt-4">
        <button
          class="flex flex-col gap-3 items-start"
          @click="activeTab = 'general'"
        >
          <span class="px-2 text-sm font-semibold" :class="activeTab === 'general' ? 'text-[#A3E5D9]' : 'text-[#F1F2F4]'">
            {{ t('documents.tabGeneral') }}
          </span>
          <div class="w-full h-1 rounded-t-[8px]" :class="activeTab === 'general' ? 'bg-[#A3E5D9]' : 'bg-[#F1F2F4] opacity-0'" />
        </button>
        <button
          class="flex flex-col gap-3 items-start"
          @click="activeTab = 'payment'"
        >
          <span class="px-2 text-sm font-semibold" :class="activeTab === 'payment' ? 'text-[#A3E5D9]' : 'text-[#F1F2F4]'">
            {{ t('documents.tabPayment') }}
          </span>
          <div class="w-full h-1 rounded-t-[8px]" :class="activeTab === 'payment' ? 'bg-[#A3E5D9]' : 'bg-[#F1F2F4] opacity-0'" />
        </button>
      </div>
    </div>

    <!-- ========================================
         General Documents Tab
         ======================================== -->
    <div v-if="activeTab === 'general'" class="px-4 md:px-6 pt-4">
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-4">
        <div class="flex items-center gap-2">
          <File class="size-6 text-[#F1F2F4]" />
          <h2 class="text-base md:text-lg font-semibold text-[#F1F2F4]">{{ t('documents.uploadedDocuments') }}</h2>
        </div>
        <button
          v-if="false"
          class="flex h-10 items-center gap-2 rounded-[12px] border border-[#A3E5D9] px-4 text-sm font-semibold text-white transition-all hover:bg-white/5 w-full md:w-auto justify-center md:justify-start"
          @click="router.push('/profile/documents/upload')"
        >
          <FileUp class="size-5" />
          {{ t('documents.uploadNewDocument') }}
        </button>
      </div>

      <div class="overflow-x-auto rounded-[12px] border border-cnx-card-border shadow-[0px_4px_10px_0px_rgba(66,66,66,0.07)]">
        <div class="flex bg-[#2F333C] border-b border-[#3E434F] min-w-[400px]">
          <div class="flex-1 p-3 text-xs font-medium text-white">{{ t('documents.colDocumentType') }}</div>
          <div class="flex-1 p-3 text-xs font-medium text-white hidden md:block">{{ t('documents.colDate') }}</div>
          <div class="flex-1 p-3 text-xs font-medium text-white">{{ t('documents.colStatus') }}</div>
          <div class="w-12 md:w-16" />
        </div>
        <div class="bg-[rgba(47,51,60,0.5)] py-1 min-w-[400px]">
          <div v-if="loadingGeneral" class="py-8 text-center text-sm text-white/40">{{ t('documents.loading') }}</div>
          <div v-else-if="loadGeneralError" class="py-8 text-center text-sm text-cnx-error">{{ loadGeneralError }}</div>
          <div v-else-if="paginatedGeneral.length === 0" class="py-8 text-center text-sm text-white/40">{{ t('documents.noGeneralData') }}</div>
          <template v-else>
            <div v-for="item in paginatedGeneral" :key="item.id" class="flex items-center">
              <div class="flex-1 p-3 text-xs text-white">{{ item.uploadConfig?.title || item.uploadConfig?.type || item.type || '-' }}</div>
              <div class="flex-1 p-3 text-xs text-white/60 hidden md:block">{{ item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '-' }}</div>
              <div class="flex-1 p-3">
                <div class="flex flex-col gap-1">
                  <span
                    class="inline-flex items-center rounded-[16px] px-2 py-px text-[10px] font-medium text-white w-fit"
                    :class="getStatusColor(item.status)"
                  >
                    {{ getStatusLabel(item.status) }}
                  </span>
                  <span v-if="item.declineReason" class="text-[10px] text-[#FF4E45]">{{ item.declineReason }}</span>
                </div>
              </div>
              <div class="w-16" />
            </div>
          </template>
        </div>
      </div>

      <!-- Pagination -->
      <div v-if="generalTotalPages > 1" class="mt-4 flex justify-center">
        <div class="flex items-start gap-2">
          <button class="flex items-center justify-center rounded-[10px] p-1.5" :disabled="generalPage === 1" @click="generalPage--">
            <ChevronLeft class="size-5 text-white/60" />
          </button>
          <template v-for="page in getVisiblePages(generalPage, generalTotalPages)" :key="page">
            <button
              v-if="typeof page === 'number'"
              class="flex size-8 items-center justify-center rounded-[10px] text-xs font-semibold transition-colors"
              :class="page === generalPage ? 'bg-[#35BEAD] text-[#F1F2F4]' : 'border border-[rgba(163,229,217,0.2)] text-[#F1F2F4]'"
              @click="generalPage = page"
            >
              {{ page }}
            </button>
            <div v-else class="flex size-8 items-center justify-center rounded-[10px] border border-[rgba(163,229,217,0.2)] text-xs font-semibold text-[#F1F2F4]">...</div>
          </template>
          <button class="flex items-center justify-center rounded-[10px] p-1.5" :disabled="generalPage === generalTotalPages" @click="generalPage++">
            <ChevronRight class="size-5 text-white/60" />
          </button>
        </div>
      </div>
    </div>

    <!-- ========================================
         Payment Details Tab
         ======================================== -->
    <div v-if="activeTab === 'payment'" class="px-4 md:px-6 pt-4">
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-4">
        <div class="flex items-center gap-2">
          <File class="size-6 text-[#F1F2F4]" />
          <h2 class="text-base md:text-lg font-semibold text-[#F1F2F4]">{{ t('documents.paymentDetailsTitle') }}</h2>
        </div>
        <button
          class="flex h-10 items-center gap-2 rounded-[12px] border border-[#A3E5D9] px-4 text-sm font-semibold text-white transition-all hover:bg-white/5 w-full md:w-auto justify-center md:justify-start"
          @click="router.push('/profile/documents/upload-payment')"
        >
          <FileUp class="size-5" />
          {{ t('documents.uploadNew') }}
        </button>
      </div>

      <div class="overflow-x-auto rounded-[12px] border border-cnx-card-border shadow-[0px_4px_10px_0px_rgba(66,66,66,0.07)]">
        <div class="flex bg-[#2F333C] border-b border-[#3E434F] min-w-[400px]">
          <div class="flex-1 p-3 text-xs font-medium text-white">{{ t('documents.colTitle') }}</div>
          <div class="flex-1 p-3 text-xs font-medium text-white hidden md:block">{{ t('documents.colDetails') }}</div>
          <div class="flex-1 p-3 text-xs font-medium text-white">{{ t('documents.colStatus') }}</div>
          <div class="w-[80px] md:w-[112px] p-3" />
        </div>
        <div class="bg-[rgba(47,51,60,0.5)] py-1 min-w-[400px]">
          <div v-if="loadingPayment" class="py-8 text-center text-sm text-white/40">{{ t('documents.loading') }}</div>
          <div v-else-if="loadPaymentError" class="py-8 text-center text-sm text-cnx-error">{{ loadPaymentError }}</div>
          <div v-else-if="paginatedPayment.length === 0" class="py-8 text-center text-sm text-white/40">{{ t('documents.noData') }}</div>
          <template v-else>
            <div v-for="item in paginatedPayment" :key="item.id!" class="flex items-center">
              <div class="flex-1 p-3 text-xs text-white">{{ item.uploadConfig?.title || item.description || '-' }}</div>
              <div class="flex-1 p-3 text-xs text-white truncate hidden md:block">{{ item.number || (item.data && item.data.length > 0 ? item.data.join(', ') : '-') }}</div>
              <div class="flex-1 p-3">
                <span
                  class="inline-flex items-center rounded-[16px] px-2 py-px text-[10px] font-medium text-white"
                  :class="getStatusColor(item.status)"
                >
                  {{ getStatusLabel(item.status) }}
                </span>
              </div>
              <div class="flex w-[80px] md:w-[112px] items-center gap-1 md:gap-2 px-2 md:px-3 py-1">
                <button class="rounded-[12px] p-1.5 md:p-2.5 transition-colors hover:bg-white/5" @click="openDetail(item)">
                  <FileSearch class="size-4 md:size-5 text-white/60" />
                </button>
                <button class="rounded-[12px] p-1.5 md:p-2.5 transition-colors hover:bg-white/5" @click="openDeleteConfirm(item.id!)">
                  <Trash2 class="size-4 md:size-5 text-white/60" />
                </button>
              </div>
            </div>
          </template>
        </div>
      </div>

      <!-- Pagination -->
      <div v-if="paymentTotalPages > 1" class="mt-4 flex justify-center">
        <div class="flex items-start gap-2">
          <button class="flex items-center justify-center rounded-[10px] p-1.5" :disabled="paymentPage === 1" @click="paymentPage--">
            <ChevronLeft class="size-5 text-white/60" />
          </button>
          <template v-for="page in getVisiblePages(paymentPage, paymentTotalPages)" :key="page">
            <button
              v-if="typeof page === 'number'"
              class="flex size-8 items-center justify-center rounded-[10px] text-xs font-semibold transition-colors"
              :class="page === paymentPage ? 'bg-[#35BEAD] text-[#F1F2F4]' : 'border border-[rgba(163,229,217,0.2)] text-[#F1F2F4]'"
              @click="paymentPage = page"
            >
              {{ page }}
            </button>
            <div v-else class="flex size-8 items-center justify-center rounded-[10px] border border-[rgba(163,229,217,0.2)] text-xs font-semibold text-[#F1F2F4]">...</div>
          </template>
          <button class="flex items-center justify-center rounded-[10px] p-1.5" :disabled="paymentPage === paymentTotalPages" @click="paymentPage++">
            <ChevronRight class="size-5 text-white/60" />
          </button>
        </div>
      </div>
    </div>

    <!-- ========================================
         Payment Detail Modal
         ======================================== -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition-all duration-300 ease-out"
        leave-active-class="transition-all duration-200 ease-in"
        enter-from-class="opacity-0" enter-to-class="opacity-100"
        leave-from-class="opacity-100" leave-to-class="opacity-0"
      >
        <div v-if="showDetailModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" @click.self="showDetailModal = false">
          <div class="mx-4 w-full max-w-[480px] rounded-[24px] border border-cnx-card-border bg-[#0D2C32] p-6">
            <!-- Header -->
            <div class="mb-6 flex items-center justify-between">
              <h3 class="text-base font-semibold text-white">{{ t('documents.paymentDetailModal') }}</h3>
              <button class="text-white/60 hover:text-white transition-colors" @click="showDetailModal = false">
                <X class="size-5" />
              </button>
            </div>

            <div class="flex flex-col gap-4">
              <!-- Payment Method type -->
              <div v-if="selectedDetail?.uploadConfig?.title" class="flex items-center justify-between">
                <span class="text-sm text-white/60">{{ t('documents.paymentMethodField') }}</span>
                <span class="text-sm font-medium text-white">{{ selectedDetail.uploadConfig.title }}</span>
              </div>
              <!-- Structured fields from config -->
              <div v-for="field in detailFields" :key="field.label" class="flex items-center justify-between">
                <span class="text-sm text-white/60">{{ field.label }}</span>
                <span class="text-sm font-medium text-white break-all text-right max-w-[60%]">{{ field.value }}</span>
              </div>
              <!-- Status -->
              <div class="flex items-center justify-between">
                <span class="text-sm text-white/60">{{ t('documents.statusField') }}</span>
                <span class="inline-flex items-center rounded-[16px] px-2 py-px text-[10px] font-medium text-white" :class="getStatusColor(selectedDetail?.status)">
                  {{ getStatusLabel(selectedDetail?.status) }}
                </span>
              </div>
              <!-- Decline Reason -->
              <div v-if="selectedDetail?.declineReason" class="flex items-center justify-between">
                <span class="text-sm text-white/60">{{ t('documents.declineReasonField') }}</span>
                <span class="text-sm font-medium text-[#FF4E45]">{{ selectedDetail.declineReason }}</span>
              </div>
              <!-- Uploaded Files/Images -->
              <div v-if="detailBlobUrls.length > 0" class="flex flex-col gap-3 pt-2 border-t border-white/10">
                <span class="text-sm text-white/60">{{ t('documents.uploadedFiles') }}</span>
                <div class="flex flex-col gap-2">
                  <a
                    v-for="(blobUrl, idx) in detailBlobUrls"
                    :key="idx"
                    :href="blobUrl"
                    target="_blank"
                    class="block overflow-hidden rounded-[12px] border border-white/10"
                  >
                    <img :src="blobUrl" :alt="`Uploaded file ${idx + 1}`" class="w-full object-contain max-h-[200px] bg-black/20" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- ========================================
         Delete Confirmation Modal
         ======================================== -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition-all duration-300 ease-out"
        leave-active-class="transition-all duration-200 ease-in"
        enter-from-class="opacity-0" enter-to-class="opacity-100"
        leave-from-class="opacity-100" leave-to-class="opacity-0"
      >
        <div v-if="showDeleteModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" @click.self="showDeleteModal = false">
          <div class="mx-4 w-full max-w-[480px] rounded-[24px] border border-cnx-card-border bg-[#0D2C32] px-6 pt-6 pb-6 text-center">
            <!-- Trash icon -->
            <div class="mx-auto mb-4 flex size-14 items-center justify-center">
              <Trash2 class="size-10 text-[#FF4E45]" :stroke-width="1.5" />
            </div>
            <h3 class="mb-2 text-lg font-semibold text-white">{{ t('documents.deleteConfirmTitle') }}</h3>
            <p class="mb-6 text-sm text-white/60">
              {{ t('documents.deleteConfirmMessage') }}
            </p>
            <p v-if="deleteError" class="mb-4 text-sm text-cnx-error">{{ deleteError }}</p>
            <div class="flex gap-4">
              <button
                class="flex-1 h-10 rounded-[12px] border border-[#A3E5D9] text-sm font-semibold text-white transition-all hover:bg-white/5"
                @click="showDeleteModal = false"
              >
                {{ t('common.cancel') }}
              </button>
              <button
                class="relative flex-1 h-10 overflow-hidden rounded-[12px] text-sm font-semibold text-white transition-all hover:brightness-110"
                @click="confirmDelete"
              >
                <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
                <span class="relative">{{ t('common.delete') }}</span>
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- ========================================
         Delete Success Modal
         ======================================== -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition-all duration-300 ease-out"
        leave-active-class="transition-all duration-200 ease-in"
        enter-from-class="opacity-0" enter-to-class="opacity-100"
        leave-from-class="opacity-100" leave-to-class="opacity-0"
      >
        <div v-if="showDeleteSuccess" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" @click.self="showDeleteSuccess = false">
          <div class="mx-4 w-full max-w-[480px] rounded-[24px] border border-cnx-card-border bg-[#0D2C32] px-6 pt-6 pb-6 text-center">
            <div class="mx-auto mb-4 flex size-14 items-center justify-center">
              <CircleCheck class="size-10 text-[#A3E5D9]" :stroke-width="1.5" />
            </div>
            <h3 class="mb-2 text-lg font-semibold text-white">{{ t('documents.deleteSuccessTitle') }}</h3>
            <p class="text-sm text-white/60">{{ t('documents.deleteSuccessMessage') }}</p>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
