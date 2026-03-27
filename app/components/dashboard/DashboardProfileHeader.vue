<script setup lang="ts">
import defaultAvatarImg from '~/assets/images/default-avatar.png'
import badgeImg from '~/assets/images/badge-deposit-100k.png'
import iconCheckCircle from '~/assets/images/icon-check-circle.svg'
import iconHourglass from '~/assets/images/icon-hourglass.svg'

// Mock profile data
const profile = {
  name: 'Philip Rosenbaum',
  clientId: '26345',
  avatar: defaultAvatarImg,
  kycStatus: 'Approved' as const,
  paymentStatus: 'Approved' as const,
  twoFaStatus: 'Not Enable' as const,
}

// Action buttons for funds management
const actionButtons = [
  { label: 'Deposit', to: '/funds/deposit' },
  { label: 'Transfer', to: '/funds/transfer' },
  { label: 'Withdraw', to: '/funds/withdraw' },
  { label: 'History', to: '/funds/history' },
]
</script>

<template>
  <div
    class="flex flex-col gap-6 rounded-2xl border border-[#002f35] bg-gradient-to-r from-[rgba(19,52,56,0.6)] to-[rgba(35,37,38,0.6)] p-4 md:p-6 md:flex-row md:items-center md:justify-between"
  >
    <!-- Left side: Avatar + Info -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
      <!-- Avatar -->
      <div class="size-[90px] shrink-0 overflow-hidden rounded-full">
        <img
          :src="profile.avatar"
          alt="Profile avatar"
          class="size-full object-cover"
        />
      </div>

      <!-- Info -->
      <div class="flex flex-col gap-2">
        <!-- Client ID -->
        <div class="flex items-center gap-1">
          <span class="text-sm text-[#9fa6b4]">Client ID :</span>
          <span class="text-sm font-medium text-white">{{ profile.clientId }}</span>
        </div>

        <!-- Name + Badge -->
        <div class="flex items-center gap-2">
          <h2 class="text-2xl font-semibold leading-[38px] text-white md:text-[32px]">
            {{ profile.name }}
          </h2>
          <img
            :src="badgeImg"
            alt="Badge"
            class="size-[36px] shrink-0 object-cover"
          />
        </div>

        <!-- Status Row -->
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <!-- KYC Status -->
          <div class="flex items-center gap-1">
            <span class="text-sm text-[#9fa6b4]">KYC status :</span>
            <span class="text-sm font-medium text-cnx-primary-light">{{ profile.kycStatus }}</span>
            <img :src="iconCheckCircle" alt="Approved" class="size-4 shrink-0" />
          </div>

          <!-- Separator -->
          <div class="mx-0 hidden h-[18px] w-px bg-[#9fa6b4]/40 sm:block" />

          <!-- Payment Details -->
          <div class="flex items-center gap-1">
            <span class="text-sm text-[#9fa6b4]">Payment Details :</span>
            <span class="text-sm font-medium text-cnx-primary-light">{{ profile.paymentStatus }}</span>
            <img :src="iconCheckCircle" alt="Approved" class="size-4 shrink-0" />
          </div>

          <!-- Separator -->
          <div class="mx-0 hidden h-[18px] w-px bg-[#9fa6b4]/40 sm:block" />

          <!-- 2FA Status -->
          <div class="flex items-center gap-1">
            <span class="text-sm text-[#9fa6b4]">2FA Authentication :</span>
            <span class="text-sm font-medium text-white">{{ profile.twoFaStatus }}</span>
            <img :src="iconHourglass" alt="Not enabled" class="size-4 shrink-0" />
          </div>
        </div>
      </div>
    </div>

    <!-- Right side: 2x2 button grid -->
    <div class="grid grid-cols-2 gap-2.5 md:w-auto md:min-w-[267px]">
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
