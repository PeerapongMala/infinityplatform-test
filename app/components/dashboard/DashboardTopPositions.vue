<script setup lang="ts">
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { Doughnut } from 'vue-chartjs'
import type { ChartData, ChartOptions } from 'chart.js'

ChartJS.register(ArcElement, Tooltip, Legend)

interface PositionItem {
  label: string
  percentage: number
  color: string
}

const positions: PositionItem[] = [
  { label: 'XAUUSD', percentage: 90, color: '#35BEAD' },
  { label: 'EURUSD', percentage: 6, color: '#2ea393' },
  { label: 'USDJPY', percentage: 3, color: '#004750' },
  { label: 'Other', percentage: 1, color: '#002529' },
]

const chartData = computed<ChartData<'doughnut'>>(() => ({
  labels: positions.map((p) => p.label),
  datasets: [
    {
      data: positions.map((p) => p.percentage),
      backgroundColor: positions.map((p) => p.color),
      borderWidth: 0,
      hoverBorderWidth: 0,
    },
  ],
}))

const chartOptions: ChartOptions<'doughnut'> = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '65%',
  plugins: {
    legend: {
      display: false,
    },
    tooltip: {
      backgroundColor: 'rgba(0,47,53,0.9)',
      titleColor: '#A3E5D9',
      bodyColor: '#fff',
      borderColor: 'rgba(163,229,217,0.2)',
      borderWidth: 1,
      padding: 10,
      cornerRadius: 8,
      titleFont: {
        family: 'Montserrat',
        size: 12,
      },
      bodyFont: {
        family: 'Montserrat',
        size: 12,
      },
      callbacks: {
        label: (context) => {
          return ` ${context.label}: ${context.parsed}%`
        },
      },
    },
  },
}

const topPosition = positions[0]
const otherPositions = positions.slice(1)
</script>

<template>
  <div
    class="bg-gradient-to-b from-[rgba(163,229,217,0.3)] to-[rgba(26,94,99,0.3)] border border-[#002f35] rounded-3xl p-4 overflow-hidden"
  >
    <!-- Title -->
    <h3 class="text-white text-lg font-semibold text-center mb-4">
      TOP 3 POSITIONS
    </h3>

    <!-- Donut Chart -->
    <div class="flex justify-center mb-4">
      <div class="h-[180px] w-[180px]">
        <ClientOnly>
          <Doughnut :data="chartData" :options="chartOptions" />
          <template #fallback>
            <div class="h-full w-full animate-pulse rounded-full bg-white/5" />
          </template>
        </ClientOnly>
      </div>
    </div>

    <!-- Summary Bar -->
    <div class="bg-gradient-to-l from-[#1f5d5f] to-[#c7fff5] rounded-2xl p-4">
      <div class="flex items-center justify-between gap-4">
        <!-- Top position (left) -->
        <div class="flex flex-col gap-1">
          <div class="flex items-center gap-2">
            <span
              class="size-2.5 rounded-full shrink-0"
              :style="{ backgroundColor: topPosition.color }"
            />
            <span class="text-[#1d1d1f] text-sm font-medium">{{ topPosition.label }}</span>
          </div>
          <span class="text-[#007373] text-[32px] font-semibold leading-tight">
            {{ topPosition.percentage }}%
          </span>
        </div>

        <!-- Other positions (right) -->
        <div class="flex flex-col gap-2">
          <div
            v-for="pos in otherPositions"
            :key="pos.label"
            class="flex items-center gap-2"
          >
            <span
              class="size-2 rounded-full shrink-0"
              :style="{ backgroundColor: pos.color }"
            />
            <span class="text-[#1d1d1f] text-xs whitespace-nowrap">
              {{ pos.label }}
            </span>
            <span class="text-[#1d1d1f] text-xs font-semibold">
              {{ pos.percentage }}%
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
