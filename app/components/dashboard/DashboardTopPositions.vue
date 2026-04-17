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

const { t } = useI18n()

interface TopPosition {
  symbol: string
  percentage: number
}

const COLORS = ['#35BEAD', '#2ea393', '#004750', '#002529']

const { accessToken } = useAuth()
const positions = ref<TopPosition[]>([])

onMounted(async () => {
  if (!accessToken.value) return
  try {
    const res = await $fetch<{ success: boolean; data: { top_positions: TopPosition[] } }>('/api/challenge/positions', {
      headers: { Authorization: `Bearer ${accessToken.value}` },
    })
    if (res.success && res.data.top_positions?.length) {
      positions.value = res.data.top_positions
    }
  }
  catch {
    // API unavailable
  }
})

const chartData = computed<ChartData<'doughnut'>>(() => ({
  labels: positions.value.map(p => p.symbol),
  datasets: [
    {
      data: positions.value.map(p => p.percentage),
      backgroundColor: positions.value.map((_, i) => COLORS[i] || COLORS[COLORS.length - 1]),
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
      titleFont: { family: 'Montserrat', size: 12 },
      bodyFont: { family: 'Montserrat', size: 12 },
      callbacks: {
        label: (context) => ` ${context.label}: ${context.parsed}%`,
      },
    },
  },
}

const topPosition = computed(() => positions.value[0])
const otherPositions = computed(() => positions.value.slice(1))
</script>

<template>
  <div
    class="bg-gradient-to-b from-[rgba(163,229,217,0.3)] to-[rgba(26,94,99,0.3)] border border-cnx-card-border rounded-3xl p-4 overflow-hidden"
  >
    <!-- Title -->
    <h3 class="text-white text-lg font-semibold text-center mb-4">
      {{ t('dashboard.top3Positions') }}
    </h3>

    <!-- Empty State -->
    <div v-if="positions.length === 0" class="py-10 text-center text-sm text-[#9fa6b4]">
      {{ t('dashboard.noPositionData') }}
    </div>

    <template v-else>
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
        <div class="flex flex-wrap items-center justify-between gap-3">
          <!-- Top position (left) -->
          <div v-if="topPosition" class="flex flex-col gap-1">
            <div class="flex items-center gap-2">
              <span
                class="size-2.5 rounded-full shrink-0"
                :style="{ backgroundColor: COLORS[0] }"
              />
              <span class="text-[#1d1d1f] text-sm font-medium">{{ topPosition.symbol }}</span>
            </div>
            <span class="text-[#007373] text-2xl md:text-[32px] font-semibold leading-tight">
              {{ topPosition.percentage }}%
            </span>
          </div>

          <!-- Other positions (right) -->
          <div class="flex flex-col gap-2">
            <div
              v-for="(pos, index) in otherPositions"
              :key="pos.symbol"
              class="flex items-center gap-2"
            >
              <span
                class="size-2 rounded-full shrink-0"
                :style="{ backgroundColor: COLORS[index + 1] || COLORS[COLORS.length - 1] }"
              />
              <span class="text-[#1d1d1f] text-xs whitespace-nowrap">
                {{ pos.symbol }}
              </span>
              <span class="text-[#1d1d1f] text-xs font-semibold">
                {{ pos.percentage }}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
