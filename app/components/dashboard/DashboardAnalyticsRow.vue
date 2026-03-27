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

type Period = 'weekly' | 'monthly'

const activePeriod = ref<Period>('weekly')

// Behavioral Bias data
const totalTrades = 506
const bearTrades = 243
const bullTrades = 263
const bearPercent = ((bearTrades / totalTrades) * 100).toFixed(1)
const bullPercent = ((bullTrades / totalTrades) * 100).toFixed(1)

// Win/Lose Rate data
interface DayData {
  day: string
  amount: number
  isLoss: boolean
}

const weeklyData: DayData[] = [
  { day: 'Mon', amount: 116, isLoss: false },
  { day: 'Tue', amount: 89, isLoss: false },
  { day: 'Wed', amount: 142, isLoss: false },
  { day: 'Thu', amount: 116, isLoss: true },
  { day: 'Fri', amount: 198, isLoss: false },
  { day: 'Sat', amount: 67, isLoss: false },
  { day: 'Sun', amount: 54, isLoss: false },
]

const monthlyData: DayData[] = [
  { day: 'Mon', amount: 432, isLoss: false },
  { day: 'Tue', amount: 318, isLoss: false },
  { day: 'Wed', amount: 527, isLoss: false },
  { day: 'Thu', amount: 289, isLoss: true },
  { day: 'Fri', amount: 641, isLoss: false },
  { day: 'Sat', amount: 178, isLoss: false },
  { day: 'Sun', amount: 145, isLoss: false },
]

const currentDayData = computed(() =>
  activePeriod.value === 'weekly' ? weeklyData : monthlyData,
)

const bestDay = computed(() => {
  const data = currentDayData.value
  const best = data.reduce((a, b) => (a.amount > b.amount && !a.isLoss ? a : b))
  return best.day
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
          const prefix = dayData.isLoss ? '-' : ''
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
      const value = dataset.data[index] as number
      const prefix = dayData.isLoss ? '-$' : '$'
      ctx.fillStyle = dayData.isLoss ? '#ef4444' : '#A3E5D9'
      ctx.fillText(`${prefix}${value}`, bar.x, bar.y - 6)
    })

    ctx.restore()
  },
}
</script>

<template>
  <div class="flex flex-col md:flex-row gap-6">
    <!-- Left Card: Behavioral Bias -->
    <div
      class="bg-gradient-to-b from-[rgba(163,229,217,0.3)] to-[rgba(26,94,99,0.3)] border border-[#002f35] rounded-2xl p-6 flex-1"
    >
      <!-- Header -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2">
          <span class="size-2 rounded-full bg-[#35BEAD]" />
          <span class="text-white text-xs">Behavioral Bias</span>
        </div>
        <span class="text-white text-xs">
          Total Trades : <span class="font-semibold">{{ totalTrades }}</span>
        </span>
      </div>

      <!-- Bear or Bull -->
      <div class="flex items-center justify-between mb-6">
        <!-- Bear image -->
        <div class="w-[145px] h-[77px] flex items-center justify-center">
          <img
            :src="bearImg"
            alt="Bear"
            class="h-[77px] w-[104px] object-contain -scale-x-100"
          />
        </div>

        <!-- Text -->
        <div class="flex items-center gap-2">
          <span class="text-white text-2xl font-semibold leading-7">BEAR</span>
          <span class="text-cnx-gray text-sm">or</span>
          <span class="text-white text-2xl font-semibold leading-7">BULL</span>
        </div>

        <!-- Bull image -->
        <div class="w-[145px] h-[87px] flex items-center justify-center">
          <img
            :src="bullImg"
            alt="Bull"
            class="h-[82px] w-[137px] object-contain"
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
      class="bg-gradient-to-b from-[rgba(163,229,217,0.3)] to-[rgba(26,94,99,0.3)] border border-[#002f35] rounded-2xl p-6 flex-1"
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
            Weekly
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
            Monthly
          </button>
        </div>

        <!-- Best Day + Legend -->
        <div class="flex items-center gap-4">
          <span class="text-white text-xs">
            Best Day : <span class="font-semibold">{{ bestDay }}</span>
          </span>
          <div class="flex items-center gap-3">
            <div class="flex items-center gap-1.5">
              <span class="size-2 rounded-full bg-[#35BEAD]" />
              <span class="text-white text-xs">Win rate</span>
            </div>
            <div class="flex items-center gap-1.5">
              <span class="size-2 rounded-full bg-[#998442]" />
              <span class="text-white text-xs">Lose rate</span>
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
