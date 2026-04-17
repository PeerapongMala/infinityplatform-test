<script setup lang="ts">
import { ArrowUpDown, ChevronLeft, ChevronRight, Search, FilterX, FileUp, X } from 'lucide-vue-next'
import type { TableRowDefinition, TableColumnDefinition, TableDefinition } from '~/types/api/shared'
import { createTransactionApi } from '~/services/api/transaction'
import { createTransferApi } from '~/services/api/transfer'

definePageMeta({ layout: 'default', middleware: 'auth' })

const { t } = useI18n()
const { authFetch } = useAuthFetch()
const transactionApi = createTransactionApi(authFetch)
const transferApi = createTransferApi(authFetch)

// ============================================
// Section 1: Pending
// ============================================

const pendingTab = ref<'transaction' | 'transfer'>('transaction')
const pendingTransactionData = ref<TableDefinition | null>(null)
const pendingTransferData = ref<TableDefinition | null>(null)
const pendingLoading = ref(false)
const actionError = ref('')

// Allowed columns per section (order matters — matches Figma design exactly)
const pendingAllowedColumns = computed(() => [
  { keys: ['id'], title: t('transactionHistory.id') },
  { keys: ['type'], title: t('transactionHistory.type') },
  { keys: ['status'], title: t('transactionHistory.status') },
  { keys: ['paymentsystem', 'payment_system', 'payment system'], title: t('transactionHistory.paymentSystem') },
  { keys: ['account'], title: t('transactionHistory.account') },
  { keys: ['createdat', 'created_at', 'date'], title: t('transactionHistory.date') },
  { keys: ['amount'], title: t('transactionHistory.amount') },
])

const historyAllowedColumns = computed(() => [
  { keys: ['id'], title: t('transactionHistory.id') },
  { keys: ['type'], title: t('transactionHistory.type') },
  { keys: ['status'], title: t('transactionHistory.status') },
  { keys: ['paymentsystem', 'payment_system', 'payment system'], title: t('transactionHistory.paymentSystem') },
  { keys: ['account'], title: t('transactionHistory.account') },
  { keys: ['createdat', 'created_at', 'date'], title: t('transactionHistory.date') },
  { keys: ['amount'], title: t('transactionHistory.amount') },
  { keys: ['currency'], title: t('transactionHistory.currency') },
  { keys: ['declinereason', 'decline_reason', 'declinedreason'], title: t('transactionHistory.declineReason') },
])

function filterAndOrderColumns(apiColumns: TableColumnDefinition[], allowed: Array<{ keys: string[]; title: string }>): TableColumnDefinition[] {
  const result: TableColumnDefinition[] = []
  for (const spec of allowed) {
    const match = apiColumns.find((col) => {
      const k = (col.key ?? '').toLowerCase().replace(/[\s_]/g, '')
      const t = (col.title ?? '').toLowerCase().replace(/[\s_]/g, '')
      return spec.keys.some(sk => sk.replace(/[\s_]/g, '') === k || sk.replace(/[\s_]/g, '') === t)
    })
    // Override title with Figma design title, keep original key for data lookup
    if (match) result.push({ ...match, title: spec.title })
  }
  return result
}

const pendingColumns = computed<TableColumnDefinition[]>(() => {
  const data = pendingTab.value === 'transaction' ? pendingTransactionData.value : pendingTransferData.value
  const cols = data?.columns || []
  return filterAndOrderColumns(cols, pendingAllowedColumns.value)
})

/** Find the status column key from table data (API may use hash keys) */
function findStatusKey(tableData: TableDefinition | null): string | null {
  if (!tableData?.columns) return null
  const col = tableData.columns.find(c => {
    const k = (c.key ?? '').toLowerCase().replace(/[\s_]/g, '')
    const t = (c.title ?? '').toLowerCase().replace(/[\s_]/g, '')
    return k === 'status' || t === 'status'
  })
  return col?.key ?? null
}

/** Get status value from a row using the resolved status key */
function getRowStatus(row: TableRowDefinition, statusKey: string | null): string {
  if (!statusKey) {
    // Fallback: search all data items for known status values
    const knownPending = ['pending', 'pending check']
    const knownHistory = ['approved', 'declined']
    const all = [...knownPending, ...knownHistory, 'fresh', 'cancelled', 'processing']
    for (const d of row.data || []) {
      if (all.includes((d.value ?? '').toLowerCase())) return d.value ?? ''
    }
    return ''
  }
  return row.data?.find(d => d.key === statusKey)?.value ?? ''
}

/** Frontend filter: only show rows with pending-like status */
function isPendingRow(row: TableRowDefinition, statusKey: string | null): boolean {
  const status = getRowStatus(row, statusKey).toLowerCase()
  return status.includes('pending')
}

/** Frontend filter: only show rows with approved/declined status */
function isHistoryRow(row: TableRowDefinition, statusKey: string | null): boolean {
  const status = getRowStatus(row, statusKey).toLowerCase()
  return status === 'approved' || status === 'declined'
}

const pendingRows = computed<TableRowDefinition[]>(() => {
  const data = pendingTab.value === 'transaction' ? pendingTransactionData.value : pendingTransferData.value
  const statusKey = findStatusKey(data)
  return (data?.rows || []).filter(row => isPendingRow(row, statusKey))
})

const pendingTransactionCount = computed(() => {
  const key = findStatusKey(pendingTransactionData.value)
  return (pendingTransactionData.value?.rows || []).filter(row => isPendingRow(row, key)).length
})
const pendingTransferCount = computed(() => {
  const key = findStatusKey(pendingTransferData.value)
  return (pendingTransferData.value?.rows || []).filter(row => isPendingRow(row, key)).length
})

// ============================================
// Section 2: History
// ============================================

const historyTab = ref<'transaction' | 'transfer'>('transaction')
const transactionHistoryData = ref<TableDefinition | null>(null)
const transferHistoryData = ref<TableDefinition | null>(null)
const historyLoading = ref(false)

const historyColumns = computed<TableColumnDefinition[]>(() => {
  const data = historyTab.value === 'transaction' ? transactionHistoryData.value : transferHistoryData.value
  const cols = data?.columns || []
  return filterAndOrderColumns(cols, historyAllowedColumns.value)
})

/** Get a cell value by column key OR title (handles hash keys from API) */
function getCellByTitle(row: TableRowDefinition, tableData: TableDefinition | null, title: string): string {
  if (!tableData?.columns) return ''
  const col = tableData.columns.find(c => {
    const t = (c.title ?? '').toLowerCase().replace(/[\s_]/g, '')
    const k = (c.key ?? '').toLowerCase().replace(/[\s_]/g, '')
    return t === title.toLowerCase().replace(/[\s_]/g, '') || k === title.toLowerCase().replace(/[\s_]/g, '')
  })
  if (!col?.key) return ''
  return row.data?.find(d => d.key === col.key)?.value ?? ''
}

/** Extract unique account values from table data */
const accountOptions = computed<string[]>(() => {
  const data = historyTab.value === 'transaction' ? transactionHistoryData.value : transferHistoryData.value
  const rows = data?.rows || []
  const accounts = new Set<string>()
  for (const row of rows) {
    const val = getCellByTitle(row, data, 'account')
    if (val && val !== '-') accounts.add(val)
  }
  return [...accounts].sort()
})

const historyRows = computed<TableRowDefinition[]>(() => {
  const data = historyTab.value === 'transaction' ? transactionHistoryData.value : transferHistoryData.value
  let rows = data?.rows || []
  const statusKey = findStatusKey(data)

  // Default status filter: only approved + declined
  if (filterStatus.value) {
    rows = rows.filter(row => getRowStatus(row, statusKey).toLowerCase() === filterStatus.value)
  }
  else {
    rows = rows.filter(row => isHistoryRow(row, statusKey))
  }

  // Search ID filter
  if (searchId.value) {
    const q = searchId.value.toLowerCase()
    rows = rows.filter(row => {
      const id = getCellByTitle(row, data, 'id')
      return id.toLowerCase().includes(q)
    })
  }

  // Type filter
  if (filterType.value) {
    rows = rows.filter(row => {
      const type = getCellByTitle(row, data, 'type').toLowerCase()
      return type === filterType.value
    })
  }

  // Account filter
  if (filterAccount.value) {
    rows = rows.filter(row => {
      const account = getCellByTitle(row, data, 'account')
      return account === filterAccount.value
    })
  }

  // Sort
  const sortEntries = Object.entries(sorting.value)
  if (sortEntries.length > 0) {
    const [sortKey, sortDir] = sortEntries[0]!
    // Find column title from the sort key
    const sortCol = data?.columns?.find(c => c.key === sortKey)
    const sortTitle = sortCol?.title || ''
    rows = [...rows].sort((a, b) => {
      const aVal = getCellByTitle(a, data, sortTitle) || getCellValue(a, sortKey)
      const bVal = getCellByTitle(b, data, sortTitle) || getCellValue(b, sortKey)
      // Try numeric comparison
      const aNum = parseFloat(aVal)
      const bNum = parseFloat(bVal)
      if (!isNaN(aNum) && !isNaN(bNum)) {
        return sortDir === 'asc' ? aNum - bNum : bNum - aNum
      }
      // String comparison
      return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal)
    })
  }

  return rows
})

const transactionHistoryCount = computed(() => {
  const data = transactionHistoryData.value
  const rows = data?.rows || []
  const statusKey = findStatusKey(data)
  return rows.filter(row => isHistoryRow(row, statusKey)).length
})

// Filters
const searchId = ref('')
const showMobileFilter = ref(false)
// Temp filter values for mobile bottom sheet
const tempFilterType = ref('')
const tempFilterStatus = ref('')
const tempFilterAccount = ref('')

function openMobileFilter() {
  tempFilterType.value = filterType.value
  tempFilterStatus.value = filterStatus.value
  tempFilterAccount.value = filterAccount.value
  showMobileFilter.value = true
}

function confirmMobileFilter() {
  filterType.value = tempFilterType.value
  filterStatus.value = tempFilterStatus.value
  filterAccount.value = tempFilterAccount.value
  showMobileFilter.value = false
}

function cancelMobileFilter() {
  showMobileFilter.value = false
}

function clearMobileFilter() {
  tempFilterType.value = ''
  tempFilterStatus.value = ''
  tempFilterAccount.value = ''
}
const filterType = ref('')
const filterStatus = ref('')
const filterAccount = ref('')

// Sorting
const sorting = ref<Record<string, string>>({})

// Pagination
const currentPage = ref(1)
const itemsPerPage = 10
const totalRows = computed(() => historyRows.value.length)
const totalPages = computed(() => Math.max(1, Math.ceil(totalRows.value / itemsPerPage)))
const paginatedRows = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  return historyRows.value.slice(start, start + itemsPerPage)
})

const paginationPages = computed(() => {
  const total = totalPages.value
  const current = currentPage.value
  const pages: (number | '...')[] = []

  if (total <= 7) {
    for (let i = 1; i <= total; i++) pages.push(i)
  }
  else {
    pages.push(1)
    if (current > 3) pages.push('...')
    const start = Math.max(2, current - 1)
    const end = Math.min(total - 1, current + 1)
    for (let i = start; i <= end; i++) pages.push(i)
    if (current < total - 2) pages.push('...')
    pages.push(total)
  }

  return pages
})

// ============================================
// Helpers
// ============================================

function getCellValue(row: TableRowDefinition, key: string): string {
  const item = row.data?.find(d => d.key === key)
  return item?.value ?? '-'
}

function getStatusClass(status: string): string {
  const s = status.toLowerCase()
  if (s === 'approved') return 'bg-cnx-teal text-white'
  if (s === 'declined') return 'bg-cnx-error text-white'
  if (s === 'pending' || s === 'processing') return 'bg-[#0BA5EC] text-white'
  if (s === 'cancelled') return 'bg-cnx-gray-light text-white'
  return 'bg-[#3E434F] text-white'
}

function capitalize(str: string): string {
  if (!str || str === '-') return str
  return str.charAt(0).toUpperCase() + str.slice(1)
}

/** Check column by key OR title (API may use different key names) */
function isStatusCol(col: TableColumnDefinition): boolean {
  const k = col.key?.toLowerCase() ?? ''
  const t = col.title?.toLowerCase() ?? ''
  return k === 'status' || t === 'status'
}

function isAccountCol(col: TableColumnDefinition): boolean {
  const k = col.key?.toLowerCase() ?? ''
  const t = col.title?.toLowerCase() ?? ''
  return k === 'account' || t === 'account'
}

// Columns to show on mobile: only ID, Type, Status
function isMobileVisibleCol(col: TableColumnDefinition): boolean {
  const t = (col.title ?? '').toLowerCase().replace(/[\s_]/g, '')
  return ['id', 'type', 'status'].includes(t)
}

function isDateCol(col: TableColumnDefinition): boolean {
  const k = (col.key ?? '').toLowerCase().replace(/[\s_]/g, '')
  const t = (col.title ?? '').toLowerCase()
  return ['createdat', 'date', 'processedat'].includes(k) || t === 'date'
}

function isAmountCol(col: TableColumnDefinition): boolean {
  const k = (col.key ?? '').toLowerCase()
  const t = (col.title ?? '').toLowerCase()
  return k === 'amount' || t === 'amount'
}

/** Format amount: raw number → 2 decimal places */
function formatAmount(value: string): string {
  if (!value || value === '-') return value
  const num = parseFloat(value)
  if (isNaN(num)) return value
  return num.toFixed(2)
}

/** Get currency from row data (key contains 'currency' to match API hash keys) */
function getRowCurrency(row: TableRowDefinition): string {
  const item = row.data?.find(d => d.key?.toLowerCase().includes('currency'))
  return item?.value ?? ''
}

/** Format ISO date (2026-01-19T06:49:12+02:00) → design format (2026-01-19 06:49) */
function formatDate(value: string): string {
  if (!value || value === '-') return value
  try {
    const d = new Date(value)
    if (isNaN(d.getTime())) return value
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    const hh = String(d.getHours()).padStart(2, '0')
    const min = String(d.getMinutes()).padStart(2, '0')
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`
  }
  catch {
    return value
  }
}

/** Check if a cell value is a known status to apply badge styling */
const knownStatuses = ['approved', 'declined', 'pending', 'processing', 'cancelled']
function isStatusValue(value: string): boolean {
  return knownStatuses.includes(value.toLowerCase())
}

const sortableColumnKeys = ['id', 'createdat', 'created_at', 'date', 'amount']

function isSortableCol(col: TableColumnDefinition): boolean {
  const k = (col.key ?? '').toLowerCase().replace(/[\s_]/g, '')
  return sortableColumnKeys.includes(k)
}

function toggleSort(field: string) {
  const current = sorting.value[field]
  if (!current || current === '') sorting.value = { [field]: 'asc' }
  else if (current === 'asc') sorting.value = { [field]: 'desc' }
  else sorting.value = {}
}

function clearFilters() {
  searchId.value = ''
  filterType.value = ''
  filterStatus.value = ''
  filterAccount.value = ''
  sorting.value = {}
  currentPage.value = 1
}

const cancellingId = ref<string | null>(null)

async function cancelTransaction(row: TableRowDefinition) {
  const data = pendingTab.value === 'transaction' ? pendingTransactionData.value : pendingTransferData.value
  const id = getCellByTitle(row, data, 'id')
  if (!id || id === '-') return
  cancellingId.value = id
  try {
    await transactionApi.cancelTransaction(id)
    // Refresh pending data
    if (pendingTab.value === 'transaction') await fetchPendingTransactions()
    else await fetchPendingTransfers()
  }
  catch {
    actionError.value = t('transactionHistory.cancelError')
  }
  finally {
    cancellingId.value = null
  }
}

/** Check if a pending row is a withdrawal (can be cancelled) */
function isWithdrawalRow(row: TableRowDefinition): boolean {
  const data = pendingTab.value === 'transaction' ? pendingTransactionData.value : pendingTransferData.value
  const type = getCellByTitle(row, data, 'type').toLowerCase()
  return type === 'withdrawal'
}

function goToPage(page: number) {
  if (page < 1 || page > totalPages.value) return
  currentPage.value = page
}

// ============================================
// Fetch Data
// ============================================

// Fallback columns when API returns no column definitions
const fallbackColumns = computed<TableColumnDefinition[]>(() => [
  { key: 'id', title: t('transactionHistory.id') },
  { key: 'type', title: t('transactionHistory.type') },
  { key: 'status', title: t('transactionHistory.status') },
  { key: 'paymentSystem', title: t('transactionHistory.paymentSystem') },
  { key: 'account', title: t('transactionHistory.account') },
  { key: 'createdAt', title: t('transactionHistory.date') },
  { key: 'amount', title: t('transactionHistory.amount') },
  { key: 'currency', title: t('transactionHistory.currency') },
])

async function fetchPendingTransactions() {
  try {
    const result = await transactionApi.getTransactions({
      tableConfig: {
        filters: [{ field: 'status', value: ['pending'] }],
        sorting: {},
        csv: false,
        withTotals: false,
      },
    })
    pendingTransactionData.value = result
  }
  catch {
    pendingTransactionData.value = { columns: fallbackColumns.value, rows: [] }
  }
}

async function fetchPendingTransfers() {
  try {
    const result = await transferApi.getTransfers({
      tableConfig: {
        filters: [{ field: 'status', value: ['pending'] }],
        sorting: {},
        csv: false,
        withTotals: false,
      },
    })
    pendingTransferData.value = result
  }
  catch {
    pendingTransferData.value = { columns: fallbackColumns.value, rows: [] }
  }
}

async function fetchTransactionHistory() {
  historyLoading.value = true
  try {
    const filters = []
    if (searchId.value) filters.push({ field: 'id', value: [searchId.value] })
    if (filterType.value) filters.push({ field: 'type', value: [filterType.value] })
    // Default: show only approved + declined; override if user selects a specific status
    if (filterStatus.value) {
      filters.push({ field: 'status', value: [filterStatus.value] })
    }
    else {
      filters.push({ field: 'status', value: ['approved', 'declined'] })
    }
    if (filterAccount.value) filters.push({ field: 'account', value: [filterAccount.value] })

    const result = await transactionApi.getTransactions({
      tableConfig: {
        filters,
        sorting: sorting.value,
        csv: false,
        withTotals: false,
      },
    })
    transactionHistoryData.value = result
  }
  catch {
    transactionHistoryData.value = { columns: fallbackColumns.value, rows: [] }
  }
  finally {
    historyLoading.value = false
  }
}

async function fetchTransferHistory() {
  historyLoading.value = true
  try {
    const filters = []
    if (searchId.value) filters.push({ field: 'id', value: [searchId.value] })
    // Default: show only approved + declined
    filters.push({ field: 'status', value: ['approved', 'declined'] })

    const result = await transferApi.getTransfers({
      tableConfig: {
        filters,
        sorting: sorting.value,
        csv: false,
        withTotals: false,
      },
    })
    transferHistoryData.value = result
  }
  catch {
    transferHistoryData.value = { columns: fallbackColumns.value, rows: [] }
  }
  finally {
    historyLoading.value = false
  }
}

const exporting = ref(false)

async function exportCsv() {
  exporting.value = true
  actionError.value = ''
  try {
    const { accessToken } = useAuth()
    const endpoint = historyTab.value === 'transaction'
      ? '/client-api/transactions'
      : '/client-api/transfers/'

    const response = await $fetch.raw(endpoint, {
      method: 'POST',
      body: {
        tableConfig: { filters: [], sorting: {}, csv: true, withTotals: false },
      },
      headers: {
        Authorization: `Bearer ${accessToken.value}`,
      },
      responseType: 'blob',
    })

    const blob = response._data as Blob
    if (!blob || blob.size === 0) {
      actionError.value = t('transactionHistory.exportError')
      return
    }

    // Convert CSV to Excel (.xlsx)
    const { read, utils, writeFile } = await import('xlsx')
    const arrayBuffer = await blob.arrayBuffer()
    const workbook = read(arrayBuffer, { type: 'array' })
    const fileName = `${historyTab.value}-history-${new Date().toISOString().slice(0, 10)}.xlsx`
    writeFile(workbook, fileName)
  }
  catch {
    actionError.value = t('transactionHistory.exportError')
  }
  finally {
    exporting.value = false
  }
}

// ============================================
// Watchers
// ============================================

watch(pendingTab, (tab) => {
  if (tab === 'transaction' && !pendingTransactionData.value) fetchPendingTransactions()
  if (tab === 'transfer' && !pendingTransferData.value) fetchPendingTransfers()
})

// Reset pagination when any filter changes
watch([searchId, filterType, filterStatus, filterAccount], () => {
  currentPage.value = 1
})

watch(historyTab, (tab) => {
  currentPage.value = 1
  if (tab === 'transaction' && !transactionHistoryData.value) fetchTransactionHistory()
  if (tab === 'transfer' && !transferHistoryData.value) fetchTransferHistory()
})

// ============================================
// Init
// ============================================

onMounted(() => {
  pendingLoading.value = true
  Promise.all([fetchPendingTransactions(), fetchPendingTransfers()]).finally(() => {
    pendingLoading.value = false
  })
  fetchTransactionHistory()
})
</script>

<template>
  <div class="h-[calc(100vh-64px)] overflow-y-auto bg-gradient-to-b from-cnx-page-bg-start to-cnx-page-bg-end">
    <!-- Page Header -->
    <div class="px-4 md:px-6 pt-5 pb-4 shrink-0">
      <!-- Breadcrumb -->
      <div class="mb-2 flex items-center gap-0.5 text-xs">
        <NuxtLink to="/" class="text-[#707A8F] hover:text-white/70 transition-colors">{{ t('common.home') }}</NuxtLink>
        <ChevronRight class="size-4 text-[#707A8F]" />
        <span class="text-[#707A8F]">{{ t('common.funds') }}</span>
        <ChevronRight class="size-4 text-[#707A8F]" />
        <span class="font-semibold text-white">{{ t('transactionHistory.breadcrumb') }}</span>
      </div>
      <!-- Title -->
      <h1 class="text-xl md:text-[28px] font-semibold md:leading-[34px] text-white uppercase">
        {{ t('transactionHistory.heading') }}
      </h1>
    </div>

    <!-- Action Error -->
    <p v-if="actionError" class="mx-4 md:mx-6 mb-2 text-sm text-cnx-error text-center">{{ actionError }}</p>

    <div class="flex flex-1 flex-col gap-4 px-4 md:px-6 pb-4 min-h-0">
      <!-- ================================================ -->
      <!-- Section 1: Pending Transactions / Transfers      -->
      <!-- ================================================ -->
      <div class="bg-[rgba(0,71,80,0.2)] border border-cnx-card-border rounded-[16px] shrink-0">
        <!-- Tabs -->
        <div class="flex gap-4 items-start pt-4 px-4 border-b border-cnx-card-border">
          <!-- Pending Transaction Tab -->
          <button
            class="flex flex-col gap-3 items-start"
            @click="pendingTab = 'transaction'"
          >
            <div class="flex gap-2 items-center px-2">
              <span
                class="text-[14px] font-semibold whitespace-nowrap"
                :class="pendingTab === 'transaction' ? 'text-[#A3E5D9]' : 'text-[#F1F2F4]'"
              >
                {{ t('transactionHistory.pendingTransaction') }}
              </span>
              <span
                v-if="pendingTransactionCount > 0"
                class="bg-[#A3E5D9] text-[#004750] rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-3"
              >
                {{ pendingTransactionCount }}
              </span>
            </div>
            <div
              class="w-full h-1 rounded-tl-[8px] rounded-tr-[8px]"
              :class="pendingTab === 'transaction' ? 'bg-[#A3E5D9]' : 'bg-[#707A8F] opacity-0'"
            />
          </button>

          <!-- Pending Transfer Tab -->
          <button
            class="flex flex-col gap-3 items-start"
            @click="pendingTab = 'transfer'"
          >
            <div class="flex gap-2 items-center px-2">
              <span
                class="text-[14px] font-semibold whitespace-nowrap"
                :class="pendingTab === 'transfer' ? 'text-[#A3E5D9]' : 'text-[#F1F2F4]'"
              >
                {{ t('transactionHistory.pendingTransfer') }}
              </span>
              <span
                v-if="pendingTransferCount > 0"
                class="bg-[#A3E5D9] text-[#004750] rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-3"
              >
                {{ pendingTransferCount }}
              </span>
            </div>
            <div
              class="w-full h-1 rounded-tl-[8px] rounded-tr-[8px]"
              :class="pendingTab === 'transfer' ? 'bg-[#A3E5D9]' : 'bg-[#707A8F] opacity-0'"
            />
          </button>
        </div>

        <!-- Pending Table -->
        <div class="p-2">
          <div class="overflow-x-auto rounded-[12px] border border-cnx-card-border shadow-[0px_4px_10px_0px_rgba(66,66,66,0.07)]">
            <!-- Loading -->
            <div v-if="pendingLoading" class="flex items-center justify-center py-12 text-sm text-white/50">
              {{ t('transactionHistory.loading') }}
            </div>

            <table v-else class="w-full">
              <!-- Header -->
              <thead>
                <tr>
                  <th
                    v-for="col in pendingColumns"
                    :key="col.key"
                    class="whitespace-nowrap border-b border-[#3E434F] bg-[#2F333C] p-3 text-left text-[12px] font-medium leading-4 text-white"
                    :class="{ 'hidden md:table-cell': !isMobileVisibleCol(col) }"
                  >
                    {{ col.title }}
                  </th>
                  <th class="whitespace-nowrap border-b border-[#3E434F] bg-[#2F333C] p-3 text-left text-[12px] font-medium leading-4 text-white w-[1%]" />
                </tr>
              </thead>

              <!-- Body -->
              <tbody>
                <tr v-if="pendingRows.length === 0">
                  <td :colspan="pendingColumns.length + 1" class="py-12 text-center text-sm text-white/50">
                    {{ pendingTab === 'transaction' ? t('transactionHistory.noPendingTransactions') : t('transactionHistory.noPendingTransfers') }}
                  </td>
                </tr>
                <tr
                  v-for="(row, idx) in pendingRows"
                  :key="idx"
                >
                  <td
                    v-for="col in pendingColumns"
                    :key="col.key"
                    class="whitespace-nowrap bg-[rgba(47,51,60,0.5)] p-3 text-[12px] font-normal leading-4 text-white"
                    :class="{ 'hidden md:table-cell': !isMobileVisibleCol(col) }"
                  >
                    <!-- Status badge (match by column key/title OR by cell value) -->
                    <template v-if="isStatusCol(col) || isStatusValue(getCellValue(row, col.key!))">
                      <span
                        class="inline-flex items-center rounded-[16px] px-2 py-px text-[10px] font-medium leading-[14px] text-white"
                        :class="getStatusClass(getCellValue(row, col.key!))"
                      >
                        {{ capitalize(getCellValue(row, col.key!)) }}
                      </span>
                    </template>

                    <!-- Account link -->
                    <template v-else-if="isAccountCol(col)">
                      <span class="text-[#A3E5D9] underline font-semibold text-[12px]">
                        {{ getCellValue(row, col.key!) }}
                      </span>
                    </template>

                    <!-- Date column -->
                    <template v-else-if="isDateCol(col)">
                      {{ formatDate(getCellValue(row, col.key!)) }}
                    </template>

                    <!-- Amount + Currency (pending shows combined, e.g. "-956.00 USD") -->
                    <template v-else-if="isAmountCol(col)">
                      {{ formatAmount(getCellValue(row, col.key!)) }} {{ getRowCurrency(row) }}
                    </template>

                    <!-- Normal cell -->
                    <template v-else>
                      {{ getCellValue(row, col.key!) }}
                    </template>
                  </td>
                  <!-- Cancel button (withdrawal only) -->
                  <td class="whitespace-nowrap bg-[rgba(47,51,60,0.5)] p-2">
                    <button
                      v-if="isWithdrawalRow(row)"
                      class="flex items-center gap-1 rounded-[8px] bg-cnx-error/10 border border-cnx-error/30 px-2.5 py-1 text-[10px] font-semibold text-cnx-error hover:bg-cnx-error/20 transition-colors whitespace-nowrap"
                      :disabled="cancellingId !== null"
                      @click="cancelTransaction(row)"
                    >
                      <X class="size-3" />
                      {{ t('common.cancel') }}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- ================================================ -->
      <!-- Section 2: Transaction / Transfer History        -->
      <!-- ================================================ -->
      <div class="flex flex-1 flex-col bg-[rgba(0,71,80,0.2)] border border-cnx-card-border rounded-[16px] overflow-clip min-h-0">
        <!-- Tabs -->
        <div class="flex gap-4 items-start pt-4 px-4 border-b border-cnx-card-border shrink-0">
          <!-- Transaction History Tab -->
          <button
            class="flex flex-col gap-3 items-start"
            @click="historyTab = 'transaction'"
          >
            <div class="flex gap-2 items-center px-2">
              <span
                class="text-[14px] font-semibold whitespace-nowrap"
                :class="historyTab === 'transaction' ? 'text-[#A3E5D9]' : 'text-[#F1F2F4]'"
              >
                {{ t('transactionHistory.heading') }}
              </span>
              <span
                v-if="transactionHistoryCount > 0"
                class="bg-[#A3E5D9] text-[#004750] rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-3"
              >
                {{ transactionHistoryCount }}
              </span>
            </div>
            <div
              class="w-full h-1 rounded-tl-[8px] rounded-tr-[8px]"
              :class="historyTab === 'transaction' ? 'bg-[#A3E5D9]' : 'bg-[#707A8F] opacity-0'"
            />
          </button>

          <!-- Transfer History Tab -->
          <button
            class="flex flex-col gap-3 items-start"
            @click="historyTab = 'transfer'"
          >
            <div class="flex gap-2 items-center px-2">
              <span
                class="text-[14px] font-semibold whitespace-nowrap"
                :class="historyTab === 'transfer' ? 'text-[#A3E5D9]' : 'text-[#F1F2F4]'"
              >
                {{ t('transactionHistory.transferHistory') }}
              </span>
            </div>
            <div
              class="w-full h-1 rounded-tl-[8px] rounded-tr-[8px]"
              :class="historyTab === 'transfer' ? 'bg-[#A3E5D9]' : 'bg-[#707A8F] opacity-0'"
            />
          </button>
        </div>

        <!-- Filter Bar -->
        <div class="flex flex-wrap items-start justify-between gap-3 px-2 py-4 shrink-0">
          <div class="flex flex-wrap gap-2.5 items-center w-full md:w-auto">
            <!-- Search ID -->
            <div class="flex items-center gap-2 bg-cnx-input-bg border border-cnx-card-border rounded-[12px] flex-1 md:flex-none md:w-[240px] h-[40px] px-3">
              <Search class="size-5 text-white/50 shrink-0" />
              <input
                v-model="searchId"
                type="text"
                :placeholder="t('transactionHistory.searchId')"
                class="bg-transparent text-[14px] text-white placeholder:text-white/50 outline-none w-full"
              />
            </div>

            <!-- Mobile: Filter button -->
            <button
              class="flex md:hidden items-center gap-2 bg-cnx-input-bg border border-cnx-card-border rounded-[12px] h-[40px] px-4 text-[14px] font-semibold text-white"
              @click="openMobileFilter"
            >
              <FilterX class="size-4" />
              {{ t('transactionHistory.filter') }}
            </button>

            <!-- Mobile: Export CSV button (circle) -->
            <button
              class="flex md:hidden items-center justify-center bg-cnx-input-bg border border-cnx-card-border rounded-[12px] size-[40px] shrink-0 disabled:opacity-40"
              :disabled="exporting"
              @click="exportCsv"
            >
              <FileUp class="size-4 text-white" />
            </button>

            <!-- Desktop filter dropdowns -->
            <div class="hidden md:flex gap-2.5 items-center">
              <!-- Select Type -->
              <div class="relative">
                <select
                  v-model="filterType"
                  class="appearance-none bg-cnx-input-bg border border-cnx-card-border rounded-[12px] w-[180px] h-[40px] px-4 pr-8 text-[14px] text-white/50 outline-none cursor-pointer"
                  :class="{ 'text-white!': filterType }"
                >
                  <option value="" class="text-white/50">{{ t('transactionHistory.selectType') }}</option>
                  <option value="deposit" class="text-white bg-cnx-input-bg">{{ t('transactionHistory.deposit') }}</option>
                  <option value="withdrawal" class="text-white bg-cnx-input-bg">{{ t('transactionHistory.withdrawal') }}</option>
                </select>
                <ChevronRight class="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-white/50 rotate-90 pointer-events-none" />
              </div>

              <!-- Select Status -->
              <div class="relative">
                <select
                  v-model="filterStatus"
                  class="appearance-none bg-cnx-input-bg border border-cnx-card-border rounded-[12px] w-[180px] h-[40px] px-4 pr-8 text-[14px] text-white/50 outline-none cursor-pointer"
                  :class="{ 'text-white!': filterStatus }"
                >
                  <option value="" class="text-white/50">{{ t('transactionHistory.selectStatus') }}</option>
                  <option value="approved" class="text-white bg-cnx-input-bg">{{ t('transactionHistory.approved') }}</option>
                  <option value="declined" class="text-white bg-cnx-input-bg">{{ t('transactionHistory.declined') }}</option>
                </select>
                <ChevronRight class="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-white/50 rotate-90 pointer-events-none" />
              </div>

              <!-- Select Account -->
              <div class="relative">
                <select
                  v-model="filterAccount"
                  class="appearance-none bg-cnx-input-bg border border-cnx-card-border rounded-[12px] w-[180px] h-[40px] px-4 pr-8 text-[14px] text-white/50 outline-none cursor-pointer"
                  :class="{ 'text-white!': filterAccount }"
                >
                  <option value="" class="text-white/50">{{ t('transactionHistory.selectAccount') }}</option>
                  <option v-for="acc in accountOptions" :key="acc" :value="acc" class="text-white bg-cnx-input-bg">
                    {{ acc }}
                  </option>
                </select>
                <ChevronRight class="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-white/50 rotate-90 pointer-events-none" />
              </div>

              <!-- Clear button -->
              <button
                class="flex items-center gap-2 h-[40px] px-4 py-3 rounded-[12px] text-[14px] font-semibold text-white"
                @click="clearFilters"
              >
                <FilterX class="size-5" />
                {{ t('transactionHistory.clear') }}
              </button>
            </div>
          </div>

          <!-- Export CSV (desktop only) -->
          <button
            class="hidden md:flex items-center gap-2 h-[40px] px-4 py-3 border border-[#A3E5D9] rounded-[12px] text-[14px] font-semibold text-white shrink-0 disabled:opacity-40"
            :disabled="exporting"
            @click="exportCsv"
          >
            <FileUp class="size-5" />
            {{ exporting ? '...' : t('transactionHistory.exportCsv') }}
          </button>
        </div>

        <!-- History Table -->
        <div class="flex-1 min-h-0 px-2 pb-4">
          <div class="h-full overflow-auto rounded-[12px] border border-cnx-card-border bg-[#0C2124]">
            <!-- Loading -->
            <div v-if="historyLoading" class="flex items-center justify-center py-16 text-sm text-white/50">
              {{ t('transactionHistory.loading') }}
            </div>

            <table v-else class="w-full">
              <!-- Header -->
              <thead class="sticky top-0 z-10">
                <tr>
                  <th
                    v-for="col in historyColumns"
                    :key="col.key"
                    class="whitespace-nowrap border-b border-[#3E434F] bg-[#2F333C] p-3 text-left text-[12px] font-medium leading-4 text-white"
                    :class="[
                      isSortableCol(col) ? 'cursor-pointer select-none' : '',
                      !isMobileVisibleCol(col) ? 'hidden md:table-cell' : ''
                    ]"
                    @click="isSortableCol(col) ? toggleSort(col.key!) : undefined"
                  >
                    <div class="flex items-center gap-1">
                      {{ col.title }}
                      <ArrowUpDown
                        v-if="isSortableCol(col)"
                        class="size-4 text-white/70"
                      />
                    </div>
                  </th>
                </tr>
              </thead>

              <!-- Body -->
              <tbody>
                <tr v-if="paginatedRows.length === 0">
                  <td :colspan="historyColumns.length" class="py-16 text-center text-sm text-white/50">
                    {{ historyTab === 'transaction' ? t('transactionHistory.noTransactions') : t('transactionHistory.noTransferHistory') }}
                  </td>
                </tr>
                <tr
                  v-for="(row, idx) in paginatedRows"
                  :key="idx"
                  class="transition-colors hover:bg-white/[0.03]"
                >
                  <td
                    v-for="col in historyColumns"
                    :key="col.key"
                    class="whitespace-nowrap bg-[rgba(47,51,60,0.5)] p-3 text-[12px] font-normal leading-4 text-white"
                    :class="{ 'hidden md:table-cell': !isMobileVisibleCol(col) }"
                  >
                    <!-- Status badge (match by column key/title OR by cell value) -->
                    <template v-if="isStatusCol(col) || isStatusValue(getCellValue(row, col.key!))">
                      <span
                        class="inline-flex items-center rounded-[16px] px-2 py-px text-[10px] font-medium leading-[14px] text-white"
                        :class="getStatusClass(getCellValue(row, col.key!))"
                      >
                        {{ capitalize(getCellValue(row, col.key!)) }}
                      </span>
                    </template>

                    <!-- Account link -->
                    <template v-else-if="isAccountCol(col)">
                      <span class="text-[#A3E5D9] underline font-semibold text-[12px]">
                        {{ getCellValue(row, col.key!) }}
                      </span>
                    </template>

                    <!-- Date column -->
                    <template v-else-if="isDateCol(col)">
                      {{ formatDate(getCellValue(row, col.key!)) }}
                    </template>

                    <!-- Amount (history shows number only, currency is separate column) -->
                    <template v-else-if="isAmountCol(col)">
                      {{ formatAmount(getCellValue(row, col.key!)) }}
                    </template>

                    <!-- Normal cell -->
                    <template v-else>
                      {{ getCellValue(row, col.key!) }}
                    </template>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Pagination -->
        <div v-if="totalPages > 1" class="flex items-center justify-center gap-2 pb-4 shrink-0">
          <!-- Prev -->
          <button
            class="flex items-center justify-center p-1.5 rounded-[10px] text-white/70 hover:text-white transition-colors"
            :class="{ 'opacity-30 pointer-events-none': currentPage === 1 }"
            @click="goToPage(currentPage - 1)"
          >
            <ChevronLeft class="size-5" />
          </button>

          <!-- Page numbers -->
          <template v-for="(page, idx) in paginationPages" :key="idx">
            <button
              v-if="page === '...'"
              class="flex items-center justify-center size-8 rounded-[10px] border border-[rgba(163,229,217,0.2)] text-[12px] font-semibold text-[#F1F2F4] cursor-default"
            >
              ...
            </button>
            <button
              v-else
              class="flex items-center justify-center size-8 rounded-[10px] text-[12px] font-semibold transition-colors"
              :class="
                page === currentPage
                  ? 'bg-gradient-to-b from-[#1C6267] to-[#002F35] text-white'
                  : 'border border-[rgba(163,229,217,0.2)] text-[#F1F2F4] hover:bg-white/5'
              "
              @click="goToPage(page as number)"
            >
              {{ page }}
            </button>
          </template>

          <!-- Next -->
          <button
            class="flex items-center justify-center p-1.5 rounded-[10px] text-white/70 hover:text-white transition-colors"
            :class="{ 'opacity-30 pointer-events-none': currentPage === totalPages }"
            @click="goToPage(currentPage + 1)"
          >
            <ChevronRight class="size-5" />
          </button>
        </div>
      </div>
    </div>

    <!-- ================================================ -->
    <!-- Mobile Filter Bottom Sheet Modal                 -->
    <!-- ================================================ -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition-all duration-300 ease-out"
        leave-active-class="transition-all duration-200 ease-in"
        enter-from-class="opacity-0" enter-to-class="opacity-100"
        leave-from-class="opacity-100" leave-to-class="opacity-0"
      >
        <div v-if="showMobileFilter" class="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm md:hidden" @click.self="cancelMobileFilter">
          <Transition
            enter-active-class="transition-transform duration-300 ease-out"
            leave-active-class="transition-transform duration-200 ease-in"
            enter-from-class="translate-y-full" enter-to-class="translate-y-0"
            leave-from-class="translate-y-0" leave-to-class="translate-y-full"
          >
            <div v-if="showMobileFilter" class="w-full rounded-t-[24px] border-t border-cnx-card-border bg-[#0D2C32] px-4 pb-6 pt-4">
              <!-- Header -->
              <div class="mb-6 flex items-center justify-between">
                <h3 class="text-lg font-semibold text-white">{{ t('transactionHistory.filter') }}</h3>
                <button class="text-white/60 hover:text-white transition-colors" @click="cancelMobileFilter">
                  <X class="size-5" />
                </button>
              </div>

              <!-- Select Type -->
              <div class="mb-4">
                <div class="relative">
                  <select
                    v-model="tempFilterType"
                    class="appearance-none bg-cnx-input-bg border border-cnx-card-border rounded-[12px] w-full h-[44px] px-4 pr-8 text-[14px] text-white/50 outline-none cursor-pointer"
                    :class="{ 'text-white!': tempFilterType }"
                  >
                    <option value="" class="text-white/50">{{ t('transactionHistory.selectType') }}</option>
                    <option value="deposit" class="text-white bg-cnx-input-bg">{{ t('transactionHistory.deposit') }}</option>
                    <option value="withdrawal" class="text-white bg-cnx-input-bg">{{ t('transactionHistory.withdrawal') }}</option>
                  </select>
                  <ChevronRight class="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-white/50 rotate-90 pointer-events-none" />
                </div>
              </div>

              <!-- Select Status -->
              <div class="mb-4">
                <div class="relative">
                  <select
                    v-model="tempFilterStatus"
                    class="appearance-none bg-cnx-input-bg border border-cnx-card-border rounded-[12px] w-full h-[44px] px-4 pr-8 text-[14px] text-white/50 outline-none cursor-pointer"
                    :class="{ 'text-white!': tempFilterStatus }"
                  >
                    <option value="" class="text-white/50">{{ t('transactionHistory.selectStatus') }}</option>
                    <option value="approved" class="text-white bg-cnx-input-bg">{{ t('transactionHistory.approved') }}</option>
                    <option value="declined" class="text-white bg-cnx-input-bg">{{ t('transactionHistory.declined') }}</option>
                  </select>
                  <ChevronRight class="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-white/50 rotate-90 pointer-events-none" />
                </div>
              </div>

              <!-- Select Account -->
              <div class="mb-4">
                <div class="relative">
                  <select
                    v-model="tempFilterAccount"
                    class="appearance-none bg-cnx-input-bg border border-cnx-card-border rounded-[12px] w-full h-[44px] px-4 pr-8 text-[14px] text-white/50 outline-none cursor-pointer"
                    :class="{ 'text-white!': tempFilterAccount }"
                  >
                    <option value="" class="text-white/50">{{ t('transactionHistory.selectAccount') }}</option>
                    <option v-for="acc in accountOptions" :key="acc" :value="acc" class="text-white bg-cnx-input-bg">
                      {{ acc }}
                    </option>
                  </select>
                  <ChevronRight class="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-white/50 rotate-90 pointer-events-none" />
                </div>
              </div>

              <!-- Clear -->
              <button class="flex items-center justify-center gap-2 w-full mb-4 text-[14px] font-semibold text-white" @click="clearMobileFilter">
                <FilterX class="size-5" />
                {{ t('transactionHistory.clear') }}
              </button>

              <!-- Confirm + Cancel buttons -->
              <div class="flex flex-col gap-3">
                <button
                  class="relative flex h-10 w-full items-center justify-center overflow-hidden rounded-[12px] text-sm font-semibold text-white transition-all hover:brightness-110"
                  @click="confirmMobileFilter"
                >
                  <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
                  <span class="relative">{{ t('deposit.confirm') }}</span>
                </button>
                <button
                  class="flex h-10 w-full items-center justify-center rounded-[12px] border border-[#A3E5D9] text-sm font-semibold text-white transition-all hover:bg-white/5"
                  @click="cancelMobileFilter"
                >
                  {{ t('common.cancel') }}
                </button>
              </div>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
