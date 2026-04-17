<script setup lang="ts">
const { t } = useI18n()

interface MarketItem {
  symbol: string
  percentage: number
}

// Mock data for market movers
const topMovers: MarketItem[] = [
  { symbol: 'XAUUSD', percentage: 90 },
  { symbol: 'EURUSD', percentage: 5 },
  { symbol: 'USDJPY', percentage: 1 },
  { symbol: 'GBPUSD', percentage: 1 },
  { symbol: 'EURJPY', percentage: 0.5 },
]

const topDecliners: MarketItem[] = [
  { symbol: 'XAUUSD', percentage: -90 },
  { symbol: 'EURUSD', percentage: -5 },
  { symbol: 'USDJPY', percentage: -1 },
  { symbol: 'GBPUSD', percentage: -1 },
  { symbol: 'EURJPY', percentage: -0.5 },
]

const formatPercentage = (value: number): string => {
  const formatted = value % 1 === 0 ? value.toString() : value.toFixed(1)
  return value > 0 ? `${formatted}%` : `${formatted}%`
}
</script>

<template>
  <div
    class="rounded-2xl border border-cnx-card-border bg-gradient-to-b from-[rgba(163,229,217,0.3)] to-[rgba(26,94,99,0.3)] p-4"
  >
    <div class="flex gap-4">
      <!-- Left column: Top 5 Market Mover -->
      <div class="flex flex-1 flex-col gap-3">
        <h3 class="text-base font-semibold leading-6 text-cnx-primary-light">
          {{ t('dashboard.top5MarketMover') }}
        </h3>
        <ul class="flex flex-col gap-2">
          <li
            v-for="item in topMovers"
            :key="item.symbol"
            class="flex items-center justify-between"
          >
            <span class="text-xs text-white">{{ item.symbol }}</span>
            <span class="text-xs text-white">{{ formatPercentage(item.percentage) }}</span>
          </li>
        </ul>
      </div>

      <!-- Vertical separator -->
      <div class="w-px shrink-0 bg-[#002f35]" />

      <!-- Right column: Top 5 Decliners -->
      <div class="flex flex-1 flex-col gap-3">
        <h3 class="text-base font-semibold leading-6 text-cnx-primary-light">
          {{ t('dashboard.top5Decliners') }}
        </h3>
        <ul class="flex flex-col gap-2">
          <li
            v-for="item in topDecliners"
            :key="item.symbol"
            class="flex items-center justify-between"
          >
            <span class="text-xs text-white">{{ item.symbol }}</span>
            <span class="text-xs text-white">{{ formatPercentage(item.percentage) }}</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
