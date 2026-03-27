<script setup lang="ts">
import { DollarSign } from 'lucide-vue-next'

interface PositionRow {
  symbol: string
  lotSize: string
  date: string
  profit: string
}

const positions: PositionRow[] = [
  { symbol: 'XAUUSD', lotSize: '1.5', date: 'Sep 29,2022', profit: '$100,000,000.20' },
  { symbol: 'GBPJPY', lotSize: '1.5', date: 'Sep 29,2022', profit: '$100,000.20' },
  { symbol: 'EURUSD', lotSize: '0.05', date: 'Sep 29,2022', profit: '$100,000.20' },
]
</script>

<template>
  <div
    class="rounded-2xl border border-[#002f35] bg-gradient-to-b from-[rgba(163,229,217,0.3)] to-[rgba(26,94,99,0.3)] p-4"
  >
    <!-- Header -->
    <div class="mb-4 flex items-center justify-center gap-2">
      <DollarSign :size="20" :stroke-width="2" class="text-cnx-primary-light" />
      <h3 class="text-lg font-semibold text-white">BEST POSITION</h3>
    </div>

    <!-- Table -->
    <div class="space-y-0">
      <!-- Table Header -->
      <div
        class="grid grid-cols-[1fr_0.7fr_1fr_1fr] items-center gap-x-2 rounded-lg bg-gradient-to-b from-[rgba(163,229,217,0.1)] to-transparent px-3 py-2"
      >
        <span class="text-left text-[10px] font-medium text-[#bdc2cb]">Symbol</span>
        <span class="text-center text-[10px] font-medium text-[#bdc2cb]">Lot size</span>
        <span class="text-center text-[10px] font-medium text-[#bdc2cb]">Date</span>
        <span class="text-right text-[10px] font-medium text-[#bdc2cb]">Profit</span>
      </div>

      <!-- Data Rows -->
      <div
        v-for="(row, index) in positions"
        :key="index"
        class="grid grid-cols-[1fr_0.7fr_1fr_1fr] items-center gap-x-2 px-3 py-[6px]"
        :class="{ 'mt-3': index > 0 }"
      >
        <span class="text-left text-xs text-white">{{ row.symbol }}</span>
        <span class="text-center text-xs text-white">{{ row.lotSize }}</span>
        <span class="text-center text-xs text-white">{{ row.date }}</span>
        <span class="text-right text-xs text-white">{{ row.profit }}</span>
      </div>
    </div>
  </div>
</template>
