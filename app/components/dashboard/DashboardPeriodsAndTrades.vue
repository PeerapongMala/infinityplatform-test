<script setup lang="ts">
import { FileUp } from 'lucide-vue-next'

const { t } = useI18n()

interface PeriodRow {
  label: string
  gain: string
  diff: string
}

interface TradeRow {
  label: string
  date: string
  amount: string
}

interface PerformanceData {
  periods: Record<string, { pnl: number; prev_pnl: number; diff_pct: number }>
  trades: {
    best_trade_usd: { value: number; date: string }
    worst_trade_usd: { value: number; date: string }
    best_trade_pips: { value: number; date: string }
    worst_trade_pips: { value: number; date: string }
  }
}

const { accessToken } = useAuth()
const perfData = ref<PerformanceData | null>(null)

onMounted(async () => {
  if (!accessToken.value) return
  try {
    const res = await $fetch<{ success: boolean; data: PerformanceData }>('/api/challenge/performance', {
      headers: { Authorization: `Bearer ${accessToken.value}` },
    })
    if (res.success) {
      perfData.value = res.data
    }
  }
  catch {
    // API unavailable
  }
})

function formatPct(value: number): string {
  if (value === 0) return '-'
  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toFixed(2)}%`
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' })
}

const periods = computed<PeriodRow[]>(() => {
  if (!perfData.value?.periods) return []
  const p = perfData.value.periods
  const keys = [
    { key: 'today', label: t('dashboard.today') },
    { key: 'this_week', label: t('dashboard.thisWeek') },
    { key: 'this_month', label: t('dashboard.thisMonth') },
    { key: 'this_year', label: t('dashboard.thisYear') },
  ]
  return keys.map(({ key, label }) => {
    const d = p[key]
    if (!d) return { label, gain: '-', diff: '-' }
    return {
      label,
      gain: formatPct(d.pnl),
      diff: formatPct(d.diff_pct),
    }
  })
})

const trades = computed<TradeRow[]>(() => {
  if (!perfData.value?.trades) return []
  const tr = perfData.value.trades
  return [
    { label: t('dashboard.bestTradeUsd'), date: formatDate(tr.best_trade_usd.date), amount: String(tr.best_trade_usd.value) },
    { label: t('dashboard.worstTradeUsd'), date: formatDate(tr.worst_trade_usd.date), amount: String(tr.worst_trade_usd.value) },
    { label: t('dashboard.bestTradePips'), date: formatDate(tr.best_trade_pips.date), amount: (tr.best_trade_pips.value > 0 ? '+' : '') + String(tr.best_trade_pips.value) },
    { label: t('dashboard.worstTradePips'), date: formatDate(tr.worst_trade_pips.date), amount: String(tr.worst_trade_pips.value) },
  ]
})
</script>

<template>
  <div
    class="rounded-2xl border border-cnx-card-border bg-gradient-to-r from-[rgba(19,52,56,0.6)] to-[rgba(35,37,38,0.6)] p-3 sm:p-4 md:p-6"
  >
    <div class="flex flex-col gap-6 md:flex-row">
      <!-- Left: Periods -->
      <div class="flex-1 min-w-0">
        <!-- Header -->
        <div class="mb-3 flex items-center justify-between">
          <h3 class="text-base font-semibold text-cnx-primary-light">{{ t('dashboard.periods') }}</h3>
          <button
            type="button"
            class="flex items-center gap-1 text-xs text-cnx-primary-light transition-opacity hover:opacity-80"
          >
            <FileUp :size="14" :stroke-width="2" />
            <span>{{ t('dashboard.export') }}</span>
          </button>
        </div>

        <!-- Table -->
        <div class="space-y-0">
          <!-- Table Header -->
          <div
            class="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 rounded-lg bg-gradient-to-b from-[rgba(163,229,217,0.1)] to-transparent px-3 py-2"
          >
            <span />
            <span class="text-right text-[10px] font-medium text-[#bdc2cb]">{{ t('dashboard.gain') }}</span>
            <span class="w-16 text-right text-[10px] font-medium text-[#bdc2cb]">{{ t('dashboard.diff') }}</span>
          </div>

          <!-- Rows -->
          <div
            v-for="(row, index) in periods"
            :key="index"
            class="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 px-3 py-2"
          >
            <span class="text-xs text-white">{{ row.label }}</span>
            <span class="text-right text-xs text-cnx-primary-light">{{ row.gain }}</span>
            <span class="w-16 text-right text-xs text-cnx-gray">{{ row.diff }}</span>
          </div>
        </div>
      </div>

      <!-- Vertical Divider -->
      <div class="hidden border-r border-[rgba(163,229,217,0.1)] md:block" />

      <!-- Right: Trades -->
      <div class="flex-1 min-w-0">
        <!-- Header -->
        <div class="mb-3 flex items-center justify-between">
          <h3 class="text-base font-semibold text-cnx-primary-light">{{ t('dashboard.trades') }}</h3>
          <button
            type="button"
            class="flex items-center gap-1 text-xs text-cnx-primary-light transition-opacity hover:opacity-80"
          >
            <FileUp :size="14" :stroke-width="2" />
            <span>{{ t('dashboard.export') }}</span>
          </button>
        </div>

        <!-- Table -->
        <div class="space-y-0">
          <!-- Table Header -->
          <div
            class="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 rounded-lg bg-gradient-to-b from-[rgba(163,229,217,0.1)] to-transparent px-3 py-2"
          >
            <span />
            <span class="w-14 text-center text-[10px] font-medium text-[#bdc2cb]">{{ t('dashboard.date') }}</span>
            <span class="w-16 text-right text-[10px] font-medium text-[#bdc2cb]">{{ t('dashboard.amount') }}</span>
          </div>

          <!-- Rows -->
          <div
            v-for="(row, index) in trades"
            :key="index"
            class="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 px-3 py-2"
          >
            <span class="text-xs text-white">{{ row.label }}</span>
            <span class="w-14 text-center text-xs text-white">{{ row.date }}</span>
            <span class="w-16 text-right text-xs text-white">{{ row.amount }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
