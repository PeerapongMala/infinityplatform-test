<script setup lang="ts">
const { t } = useI18n()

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

const { accounts, liveAccounts, loading, fetchAccountsIfNeeded } = useAccount()
const { accessToken } = useAuth()

const stackupPoints = ref(0)
const selfLotMtd = ref(0)
const selfDepositMtd = ref(0)

onMounted(async () => {
  try {
    await fetchAccountsIfNeeded()
  }
  catch {
    // Error handled in composable
  }

  if (!accessToken.value) return
  const headers = { Authorization: `Bearer ${accessToken.value}` }

  // Fetch stackup points + challenge profile in parallel
  const [stackupResult, profileResult] = await Promise.allSettled([
    $fetch<{ currentPoints: number }>('/api/stackup-points', { headers }),
    $fetch<{ success: boolean; data: { self_lot_mtd: number; self_deposit_mtd: number } }>('/api/challenge/profile-summary', { headers }),
  ])

  if (stackupResult.status === 'fulfilled') {
    stackupPoints.value = stackupResult.value.currentPoints
  }
  if (profileResult.status === 'fulfilled' && profileResult.value.success) {
    selfLotMtd.value = profileResult.value.data.self_lot_mtd
    selfDepositMtd.value = profileResult.value.data.self_deposit_mtd
  }
})

const formatCurrency = (value: number) => {
  return '$' + value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

const totalBalance = computed(() =>
  liveAccounts.value.reduce((sum, a) => sum + (a.balance || 0), 0)
)

const walletAccounts = computed(() =>
  accounts.value.filter(a => a.type?.category === 'wallet')
)

const eWalletBalance = computed(() =>
  walletAccounts.value.reduce((sum, a) => sum + (a.balance || 0), 0)
)

const stats = computed<StatCard[]>(() => [
  {
    title: t('dashboard.totalTradeVol'),
    columns: [
      { label: t('dashboard.lots'), value: selfLotMtd.value.toLocaleString('en-US', { maximumFractionDigits: 2 }) },
      { label: t('dashboard.deposits'), value: formatCurrency(selfDepositMtd.value) },
    ],
  },
  {
    title: t('dashboard.stackUpPoints'),
    displayValue: stackupPoints.value.toLocaleString('en-US'),
    displayUnit: t('dashboard.points'),
  },
  {
    title: t('dashboard.eWallet'),
    displayValue: formatCurrency(eWalletBalance.value),
  },
  {
    title: t('dashboard.totalBalance'),
    displayValue: formatCurrency(totalBalance.value),
  },
])
</script>

<template>
  <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
    <div
      v-for="(stat, index) in stats"
      :key="index"
      class="flex min-h-[120px] flex-col justify-between rounded-2xl border border-cnx-card-border bg-gradient-to-r from-[rgba(19,52,56,0.6)] to-[rgba(35,37,38,0.6)] p-4"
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
