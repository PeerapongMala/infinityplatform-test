<script setup lang="ts">
import defaultAvatarImg from '~/assets/images/default-avatar.png'
import badgeImg from '~/assets/images/badge-deposit-100k.png'
import iconCheckCircle from '~/assets/images/icon-check-circle.svg'
import iconHourglass from '~/assets/images/icon-hourglass.svg'

const { t } = useI18n()
const { user, profileStatuses, personalDetails, loading, fetchProfileExtended } = useProfile()

// Fetch profile data if not already loaded
onMounted(async () => {
  if (!user.value) {
    try {
      await fetchProfileExtended()
    }
    catch {
      // Error is handled in composable
    }
  }
})

const displayName = computed(() => {
  const first = personalDetails.value.firstName
  const last = personalDetails.value.lastName
  if (!first && !last) return ''
  return `${first} ${last}`.trim()
})

// Action buttons for funds management
const actionButtons = computed(() => [
  { label: t('dashboard.deposit'), to: '/funds/deposit' },
  { label: t('dashboard.transfer'), to: '/funds/transfer' },
  { label: t('dashboard.withdraw'), to: '/funds/withdraw' },
  { label: t('dashboard.history'), to: '/funds/history' },
])
</script>

<template>
  <div
    class="flex flex-col gap-4 rounded-2xl border border-cnx-card-border bg-gradient-to-r from-[rgba(19,52,56,0.6)] to-[rgba(35,37,38,0.6)] p-4 lg:p-6 lg:flex-row lg:items-center lg:justify-between"
  >
    <!-- Left side: Avatar + Info -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
      <!-- Avatar -->
      <div class="size-[90px] shrink-0 overflow-hidden rounded-full">
        <img
          :src="defaultAvatarImg"
          alt="Profile avatar"
          class="size-full object-cover"
        />
      </div>

      <!-- Info -->
      <div v-if="loading && !user" class="flex flex-col gap-2">
        <div class="h-4 w-24 animate-pulse rounded bg-white/10" />
        <div class="h-8 w-48 animate-pulse rounded bg-white/10" />
        <div class="h-4 w-64 animate-pulse rounded bg-white/10" />
      </div>
      <div v-else class="flex flex-col gap-2">
        <!-- Client ID -->
        <div class="flex items-center gap-1">
          <span class="text-sm text-[#9fa6b4]">{{ t('dashboard.clientId') }}</span>
          <span class="text-sm font-medium text-white">{{ personalDetails.clientId }}</span>
        </div>

        <!-- Name + Badge -->
        <div class="flex items-center gap-2">
          <h2 class="text-xl font-semibold leading-[30px] text-white sm:text-2xl sm:leading-[38px] lg:text-[32px]">
            {{ displayName }}
          </h2>
          <img
            :src="badgeImg"
            alt="Badge"
            class="size-[36px] shrink-0 object-cover"
          />
        </div>

        <!-- Status Row -->
        <div class="flex flex-wrap gap-x-4 gap-y-1 items-center">
          <template v-for="(status, index) in profileStatuses" :key="status.label">
            <div v-if="index > 0" class="hidden h-[18px] w-px bg-[#9fa6b4]/40 sm:block" />
            <div class="flex items-center gap-1">
              <span class="text-xs sm:text-sm text-[#9fa6b4]">{{ status.label }} :</span>
              <span
                class="text-xs sm:text-sm font-medium"
                :class="status.approved ? 'text-cnx-primary-light' : 'text-white'"
              >
                {{ status.value }}
              </span>
              <img
                :src="status.approved ? iconCheckCircle : iconHourglass"
                :alt="status.value"
                class="size-4 shrink-0"
              />
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- Right side: 2x2 button grid -->
    <div class="grid grid-cols-2 gap-2.5 lg:w-auto lg:min-w-[267px]">
      <NuxtLink
        v-for="action in actionButtons"
        :key="action.label"
        :to="action.to"
        class="flex h-[40px] items-center justify-center rounded-xl border border-cnx-primary-light px-4 py-3 text-center text-sm font-semibold text-white cursor-pointer transition-colors duration-200 hover:bg-cnx-primary-light/10"
      >
        {{ action.label }}
      </NuxtLink>
    </div>
  </div>
</template>
