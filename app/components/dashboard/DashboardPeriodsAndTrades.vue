<script setup lang="ts">
import { FileUp } from 'lucide-vue-next'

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

const periods: PeriodRow[] = [
  { label: 'Today', gain: '+1.01%', diff: '-2.93%' },
  { label: 'This Week', gain: '+8.93%', diff: '+14.46%' },
  { label: 'This Month', gain: '+8.93%', diff: '-10.86%' },
  { label: 'This Year', gain: '+30.49%', diff: '-' },
]

const trades: TradeRow[] = [
  { label: 'Best Trade ($)', date: 'Sep 29', amount: '38.02' },
  { label: 'Worst Trade ($)', date: 'Sep 29', amount: '-35.13' },
  { label: 'Best Trade (pips)', date: 'Sep 29', amount: '+186.8' },
  { label: 'Worst Trade (pips)', date: 'Sep 29', amount: '-300.5' },
]
</script>

<template>
  <div
    class="rounded-2xl border border-[#002f35] bg-gradient-to-r from-[rgba(19,52,56,0.6)] to-[rgba(35,37,38,0.6)] p-6"
  >
    <div class="flex flex-col gap-6 md:flex-row">
      <!-- Left: Periods -->
      <div class="flex-1 min-w-0">
        <!-- Header -->
        <div class="mb-3 flex items-center justify-between">
          <h3 class="text-base font-semibold text-cnx-primary-light">Periods</h3>
          <button
            type="button"
            class="flex items-center gap-1 text-xs text-cnx-primary-light transition-opacity hover:opacity-80"
          >
            <FileUp :size="14" :stroke-width="2" />
            <span>Export</span>
          </button>
        </div>

        <!-- Table -->
        <div class="space-y-0">
          <!-- Table Header -->
          <div
            class="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 rounded-lg bg-gradient-to-b from-[rgba(163,229,217,0.1)] to-transparent px-3 py-2"
          >
            <span />
            <span class="text-right text-[10px] font-medium text-[#bdc2cb]">Gain</span>
            <span class="w-16 text-right text-[10px] font-medium text-[#bdc2cb]">%Diff</span>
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
          <h3 class="text-base font-semibold text-cnx-primary-light">Trades</h3>
          <button
            type="button"
            class="flex items-center gap-1 text-xs text-cnx-primary-light transition-opacity hover:opacity-80"
          >
            <FileUp :size="14" :stroke-width="2" />
            <span>Export</span>
          </button>
        </div>

        <!-- Table -->
        <div class="space-y-0">
          <!-- Table Header -->
          <div
            class="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 rounded-lg bg-gradient-to-b from-[rgba(163,229,217,0.1)] to-transparent px-3 py-2"
          >
            <span />
            <span class="w-14 text-center text-[10px] font-medium text-[#bdc2cb]">Date</span>
            <span class="w-16 text-right text-[10px] font-medium text-[#bdc2cb]">Amount</span>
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
