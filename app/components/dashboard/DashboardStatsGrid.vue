<script setup lang="ts">
interface StatColumn {
  label: string
  value: string
  valueColor?: string
  unit?: string
}

interface StatCard {
  title: string
  columns?: StatColumn[]
  displayValue?: string
  displayUnit?: string
}

// Mock data for the stats grid
const stats: StatCard[] = [
  {
    title: 'TOTAL TRADE VOL.',
    columns: [
      { label: 'Lots', value: '355', unit: 'Points' },
      { label: 'Deposits', value: '355', unit: 'Points' },
    ],
  },
  {
    title: 'STACK UP POINTS',
    displayValue: '355.25',
    displayUnit: 'Lots',
  },
  {
    title: 'E-WALLET',
    displayValue: '$1,000',
  },
  {
    title: 'TOTAL BALANCE',
    displayValue: '$155,000',
  },
]
</script>

<template>
  <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
    <div
      v-for="(stat, index) in stats"
      :key="index"
      class="flex min-h-[120px] flex-col justify-between rounded-2xl border border-[#002f35] bg-gradient-to-r from-[rgba(19,52,56,0.6)] to-[rgba(35,37,38,0.6)] p-4"
    >
      <!-- Card Title -->
      <h3 class="text-base font-semibold text-white">
        {{ stat.title }}
      </h3>

      <!-- Two-column layout for TOTAL TRADE VOL. -->
      <div v-if="stat.columns" class="mt-3 flex items-end gap-6">
        <div
          v-for="(col, colIdx) in stat.columns"
          :key="colIdx"
          class="flex flex-col gap-1"
        >
          <span class="text-xs text-[#9fa6b4]">{{ col.label }}</span>
          <div class="flex items-baseline gap-1">
            <span class="text-2xl font-semibold text-cnx-teal">{{ col.value }}</span>
            <span v-if="col.unit" class="text-xs text-cnx-teal">{{ col.unit }}</span>
          </div>
        </div>
      </div>

      <!-- Single value display for other cards -->
      <div v-else class="mt-3 flex items-end justify-end">
        <div class="flex items-baseline gap-1">
          <span class="text-2xl font-semibold text-cnx-teal">{{ stat.displayValue }}</span>
          <span v-if="stat.displayUnit" class="text-xs text-cnx-teal">{{ stat.displayUnit }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
