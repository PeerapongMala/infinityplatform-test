<script setup lang="ts">
import { DollarSign } from 'lucide-vue-next'

const { t } = useI18n()

interface BestPosition {
  symbol: string
  lot: number
  profit: number
  date: string
}

const { accessToken } = useAuth()
const positions = ref<BestPosition[]>([])

onMounted(async () => {
  if (!accessToken.value) return
  try {
    const res = await $fetch<{ success: boolean; data: { best_positions: BestPosition[] } }>('/api/challenge/positions', {
      headers: { Authorization: `Bearer ${accessToken.value}` },
    })
    if (res.success) {
      positions.value = res.data.best_positions
    }
  }
  catch {
    // API unavailable
  }
})

function formatProfit(value: number): string {
  return '$' + value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
}
</script>

<template>
  <div
    class="rounded-2xl border border-cnx-card-border bg-gradient-to-b from-[rgba(163,229,217,0.3)] to-[rgba(26,94,99,0.3)] p-4"
  >
    <!-- Header -->
    <div class="mb-4 flex items-center justify-center gap-2">
      <DollarSign :size="20" :stroke-width="2" class="text-cnx-primary-light" />
      <h3 class="text-lg font-semibold text-white">{{ t('dashboard.bestPosition') }}</h3>
    </div>

    <!-- Empty State -->
    <div v-if="positions.length === 0" class="py-6 text-center text-sm text-[#9fa6b4]">
      {{ t('dashboard.noPositionData') }}
    </div>

    <!-- Table -->
    <div v-else class="space-y-0 overflow-x-auto">
      <!-- Table Header -->
      <div
        class="grid grid-cols-[1fr_0.7fr_1fr_1fr] items-center gap-x-2 rounded-lg bg-gradient-to-b from-[rgba(163,229,217,0.1)] to-transparent px-3 py-2"
      >
        <span class="text-left text-[10px] font-medium text-[#bdc2cb]">{{ t('dashboard.symbol') }}</span>
        <span class="text-center text-[10px] font-medium text-[#bdc2cb]">{{ t('dashboard.lotSize') }}</span>
        <span class="text-center text-[10px] font-medium text-[#bdc2cb]">{{ t('dashboard.date') }}</span>
        <span class="text-right text-[10px] font-medium text-[#bdc2cb]">{{ t('dashboard.profit') }}</span>
      </div>

      <!-- Data Rows -->
      <div
        v-for="(row, index) in positions"
        :key="index"
        class="grid grid-cols-[1fr_0.7fr_1fr_1fr] items-center gap-x-2 px-3 py-[6px]"
        :class="{ 'mt-3': index > 0 }"
      >
        <span class="text-left text-xs text-white">{{ row.symbol }}</span>
        <span class="text-center text-xs text-white">{{ row.lot }}</span>
        <span class="text-center text-xs text-white">{{ formatDate(row.date) }}</span>
        <span class="text-right text-xs text-white">{{ formatProfit(row.profit) }}</span>
      </div>
    </div>
  </div>
</template>
