<script setup lang="ts">
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar } from 'vue-chartjs'
import type { ChartData, ChartOptions } from 'chart.js'
import bearImg from '~/assets/images/bear.png'
import bullImg from '~/assets/images/bull.png'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const { t } = useI18n()

type Period = 'weekly' | 'monthly'

interface BiasData {
  total_trades: number
  buy_count: number
  sell_count: number
  buy_pct: number
  sell_pct: number
}

interface DayPnl {
  label: string
  pnl: number
  is_positive: boolean
}

interface DailyPnlData {
  period: string
  best_day: string
  days: DayPnl[]
}

interface DayData {
  day: string
  amount: number
  isLoss: boolean
}

const { accessToken } = useAuth()
const activePeriod = ref<Period>('weekly')
const bias = ref<BiasData>({ total_trades: 0, buy_count: 0, sell_count: 0, buy_pct: 0, sell_pct: 0 })
const dailyPnl = ref<Record<Period, DailyPnlData | null>>({ weekly: null, monthly: null })

const fetchPerformance = async (period: Period) => {
  if (!accessToken.value) return
  if (dailyPnl.value[period]) return // already loaded
  try {
    const res = await $fetch<{ success: boolean; data: { bias: BiasData; daily_pnl: DailyPnlData } }>('/api/challenge/performance', {
      headers: { Authorization: `Bearer ${accessToken.value}` },
      params: { period },
    })
    if (res.success) {
      bias.value = res.data.bias
      dailyPnl.value[period] = res.data.daily_pnl
    }
  }
  catch {
    // API unavailable
  }
}

onMounted(() => fetchPerformance('weekly'))
watch(activePeriod, (period) => fetchPerformance(period))

const totalTrades = computed(() => bias.value.total_trades)
const bearTrades = computed(() => bias.value.sell_count)
const bullTrades = computed(() => bias.value.buy_count)
const bearPercent = computed(() => bias.value.sell_pct.toFixed(1))
const bullPercent = computed(() => bias.value.buy_pct.toFixed(1))

const currentDayData = computed<DayData[]>(() => {
  const pnl = dailyPnl.value[activePeriod.value]
  if (!pnl?.days) return []
  return pnl.days.map(d => ({
    day: d.label,
    amount: Math.abs(d.pnl),
    isLoss: !d.is_positive,
  }))
})

const bestDay = computed(() => {
  const pnl = dailyPnl.value[activePeriod.value]
  return pnl?.best_day || '-'
})

// Create gradient colors for each bar
const winGreen = '#2ea393'
const loseRed = '#c43535'

const barChartData = computed<ChartData<'bar'>>(() => {
  const data = currentDayData.value

  return {
    labels: data.map((d) => d.day),
    datasets: [
      {
        data: data.map((d) => d.amount),
        backgroundColor: data.map((d) => (d.isLoss ? loseRed : winGreen)),
        borderRadius: {
          topLeft: 8,
          topRight: 8,
          bottomLeft: 0,
          bottomRight: 0,
        },
        borderSkipped: false,
        barThickness: 20,
        borderWidth: 0,
      },
    ],
  }
})

const barChartOptions = computed<ChartOptions<'bar'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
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
          const dayData = currentDayData.value[context.dataIndex]
          const prefix = dayData?.isLoss ? '-' : ''
          return ` ${prefix}$${context.parsed.y}`
        },
      },
    },
  },
  scales: {
    x: {
      grid: {
        display: false,
      },
      ticks: {
        color: '#c7c7c7',
        font: {
          family: 'Montserrat',
          size: 11,
        },
      },
      border: {
        display: false,
      },
    },
    y: {
      display: false,
      grid: {
        display: false,
      },
    },
  },
}))

// Custom plugin to draw amount labels above bars
const amountLabelPlugin = {
  id: 'amountLabels',
  afterDatasetsDraw(chart: ChartJS) {
    const { ctx } = chart
    const dataset = chart.data.datasets[0]
    const meta = chart.getDatasetMeta(0)

    ctx.save()
    ctx.font = '600 10px Montserrat'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'

    meta.data.forEach((bar, index) => {
      const dayData = currentDayData.value[index]
      const value = dataset?.data[index] as number
      const prefix = dayData?.isLoss ? '-$' : '$'
      ctx.fillStyle = dayData?.isLoss ? '#ef4444' : '#A3E5D9'
      ctx.fillText(`${prefix}${value}`, bar.x, bar.y - 6)
    })

    ctx.restore()
  },
}
</script>

<template>
  <div class="flex flex-col md:flex-row gap-4 md:gap-6 min-w-0">
    <!-- Left Card: Behavioral Bias -->
    <div
      class="bg-gradient-to-b from-[rgba(163,229,217,0.3)] to-[rgba(26,94,99,0.3)] border border-cnx-card-border rounded-2xl p-3 sm:p-4 md:p-6 flex-1 min-w-0"
    >
      <!-- Header -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2">
          <span class="size-2 rounded-full bg-[#35BEAD]" />
          <span class="text-white text-xs">{{ t('dashboard.behavioralBias') }}</span>
        </div>
        <span class="text-white text-xs">
          {{ t('dashboard.totalTrades') }} <span class="font-semibold">{{ totalTrades }}</span>
        </span>
      </div>

      <!-- Bear or Bull -->
      <div class="flex items-center justify-between mb-6">
        <!-- Bear image -->
        <div class="w-[80px] h-[60px] sm:w-[100px] sm:h-[70px] md:w-[145px] md:h-[77px] flex items-center justify-center">
          <img
            :src="bearImg"
            alt="Bear"
            class="h-full w-full object-contain -scale-x-100"
          />
        </div>

        <!-- Text -->
        <div class="flex items-center gap-1.5 sm:gap-2">
          <span class="text-white text-lg sm:text-xl md:text-2xl font-semibold leading-7">{{ t('dashboard.bear') }}</span>
          <span class="text-cnx-gray text-xs sm:text-sm">{{ t('dashboard.or') }}</span>
          <span class="text-white text-lg sm:text-xl md:text-2xl font-semibold leading-7">{{ t('dashboard.bull') }}</span>
        </div>

        <!-- Bull image -->
        <div class="w-[80px] h-[65px] sm:w-[100px] sm:h-[77px] md:w-[145px] md:h-[87px] flex items-center justify-center">
          <img
            :src="bullImg"
            alt="Bull"
            class="h-full w-full object-contain"
          />
        </div>
      </div>

      <!-- Progress Bar -->
      <div class="bg-[rgba(255,255,255,0.05)] rounded-full h-3 overflow-hidden flex mb-4">
        <div
          class="bg-gradient-to-r from-[#ee4c4c] to-[rgba(196,53,53,0.5)] h-3"
          :style="{ width: `${bearPercent}%` }"
        />
        <div
          class="h-3 flex-1 rounded-r-full"
          style="background-image: linear-gradient(169deg, #2ea393 0%, #8dffea 77%)"
        />
      </div>

      <!-- Labels -->
      <div class="flex items-center justify-between">
        <span class="text-white text-xs">
          {{ bearTrades }} ({{ bearPercent }}%)
        </span>
        <span class="text-cnx-primary-light text-xs">
          {{ bullTrades }} ({{ bullPercent }}%)
        </span>
      </div>
    </div>

    <!-- Right Card: Win/Lose Rate -->
    <div
      class="bg-gradient-to-b from-[rgba(163,229,217,0.3)] to-[rgba(26,94,99,0.3)] border border-cnx-card-border rounded-2xl p-3 sm:p-4 md:p-6 flex-1 min-w-0 overflow-hidden"
    >
      <!-- Header -->
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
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

        <!-- Best Day + Legend -->
        <div class="flex items-center gap-4">
          <span class="text-white text-xs">
            {{ t('dashboard.bestDay') }} <span class="font-semibold">{{ bestDay }}</span>
          </span>
          <div class="flex items-center gap-3">
            <div class="flex items-center gap-1.5">
              <span class="size-2 rounded-full bg-[#35BEAD]" />
              <span class="text-white text-xs">{{ t('dashboard.winRate') }}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <span class="size-2 rounded-full bg-[#998442]" />
              <span class="text-white text-xs">{{ t('dashboard.loseRate') }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Bar Chart -->
      <div class="h-[200px] sm:h-[230px]">
        <ClientOnly>
          <Bar
            :data="barChartData"
            :options="barChartOptions"
            :plugins="[amountLabelPlugin]"
          />
          <template #fallback>
            <div class="h-full w-full animate-pulse rounded-xl bg-white/5" />
          </template>
        </ClientOnly>
      </div>
    </div>
  </div>
</template>
