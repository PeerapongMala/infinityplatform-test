<script setup lang="ts">
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js'
import { Line } from 'vue-chartjs'
import type { ChartData, ChartOptions } from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend)

const { t } = useI18n()

type Period = 'weekly' | 'monthly'

interface ChartPoint {
  label: string
  traded_volume: number
  position_count: number
}

const { accessToken } = useAuth()
const activePeriod = ref<Period>('weekly')
const chartPoints = ref<Record<Period, ChartPoint[]>>({ weekly: [], monthly: [] })

const fetchChartData = async (period: Period) => {
  if (!accessToken.value) return
  if (chartPoints.value[period].length > 0) return // already loaded
  try {
    const res = await $fetch<{ success: boolean; data: { points: ChartPoint[] } }>('/api/challenge/trading-chart', {
      headers: { Authorization: `Bearer ${accessToken.value}` },
      params: { period },
    })
    if (res.success) {
      chartPoints.value[period] = res.data.points
    }
  }
  catch {
    // API unavailable
  }
}

onMounted(() => fetchChartData('weekly'))

watch(activePeriod, (period) => fetchChartData(period))

const chartData = computed<ChartData<'line'>>(() => {
  const points = chartPoints.value[activePeriod.value]

  return {
    labels: points.map(p => p.label),
    datasets: [
      {
        label: t('dashboard.tradedVolume'),
        data: points.map(p => p.traded_volume),
        borderColor: '#35BEAD',
        backgroundColor: 'rgba(53,190,173,0.15)',
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 5,
        pointHoverBackgroundColor: '#35BEAD',
        pointHoverBorderColor: '#fff',
        pointHoverBorderWidth: 2,
        borderWidth: 2,
      },
      {
        label: t('dashboard.positionAmount'),
        data: points.map(p => p.position_count),
        borderColor: '#998442',
        backgroundColor: 'rgba(153,132,66,0.15)',
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 5,
        pointHoverBackgroundColor: '#998442',
        pointHoverBorderColor: '#fff',
        pointHoverBorderWidth: 2,
        borderWidth: 2,
      },
    ],
  }
})

const chartOptions = computed<ChartOptions<'line'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: {
    mode: 'index',
    intersect: false,
  },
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
          return ` ${context.dataset.label}: ${(context.parsed.y ?? 0).toFixed(1)} ${t('dashboard.lots')}`
        },
      },
    },
  },
  scales: {
    x: {
      grid: {
        color: 'rgba(255,255,255,0.05)',
      },
      ticks: {
        color: '#c7c7c7',
        font: {
          family: 'Montserrat',
          size: 12,
        },
      },
      border: {
        display: false,
      },
    },
    y: {
      min: 0,
      grid: {
        color: 'rgba(255,255,255,0.05)',
      },
      ticks: {
        color: '#a5e5d9',
        font: {
          family: 'Montserrat',
          size: 12,
        },
        stepSize: 0.5,
        callback: (value) => `${Number(value).toFixed(1)} ${t('dashboard.lots')}`,
      },
      border: {
        display: false,
      },
    },
  },
}))
</script>

<template>
  <div
    class="bg-gradient-to-r from-[rgba(19,52,56,0.6)] to-[rgba(35,37,38,0.6)] border border-cnx-card-border rounded-2xl p-3 sm:p-4 md:p-6"
  >
    <!-- Header -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
      <!-- Title + Legend -->
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
        <h3 class="text-white text-base font-semibold tracking-wide">
          {{ t('dashboard.tradingConsistency') }}
        </h3>
        <div class="flex items-center gap-4">
          <div class="flex items-center gap-1.5">
            <span class="size-2 rounded-full bg-[#35BEAD]" />
            <span class="text-white text-xs">{{ t('dashboard.tradedVolume') }}</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="size-2 rounded-full bg-[#998442]" />
            <span class="text-white text-xs">{{ t('dashboard.positionAmount') }}</span>
          </div>
        </div>
      </div>

      <!-- Toggle -->
      <div class="border border-[rgba(163,229,217,0.1)] rounded-xl overflow-hidden flex shrink-0">
        <button
          :class="[
            'text-sm font-semibold px-4 py-2.5 transition-colors',
            activePeriod === 'weekly'
              ? 'bg-gradient-to-b from-[#1c6267] to-[#002f35] text-white'
              : 'bg-[#2f333c] text-white hover:bg-[#3a3e47]',
          ]"
          @click="activePeriod = 'weekly'"
        >
          {{ t('dashboard.weekly') }}
        </button>
        <button
          :class="[
            'text-sm font-semibold px-4 py-2.5 transition-colors',
            activePeriod === 'monthly'
              ? 'bg-gradient-to-b from-[#1c6267] to-[#002f35] text-white'
              : 'bg-[#2f333c] text-white hover:bg-[#3a3e47]',
          ]"
          @click="activePeriod = 'monthly'"
        >
          {{ t('dashboard.monthly') }}
        </button>
      </div>
    </div>

    <!-- Chart -->
    <div class="h-[280px] sm:h-[320px]">
      <ClientOnly>
        <Line :data="chartData" :options="chartOptions" />
        <template #fallback>
          <div class="h-full w-full animate-pulse rounded-xl bg-white/5" />
        </template>
      </ClientOnly>
    </div>
  </div>
</template>
