<script setup lang="ts">
import { X } from 'lucide-vue-next'
import type { AccountDefinition } from '~/types/api/account'
import accountAvatarImg from '~/assets/images/account-avatar.png'

interface Props {
  account: AccountDefinition
  iconUrl?: string
  isDemoAccount?: boolean
}

defineProps<Props>()

const emit = defineEmits<{
  close: []
}>()

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(value)
}

const formatMarginLevel = (value?: number) => {
  if (value == null) return 'XX%'
  return `${value}%`
}

// Lock body scroll when modal is open
onMounted(() => document.body.style.overflow = 'hidden')
onUnmounted(() => document.body.style.overflow = '')
</script>

<template>
  <!-- Overlay -->
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        class="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-[rgba(29,29,31,0.4)] backdrop-blur-[2.5px]"
        @click.self="emit('close')"
      >
        <!-- Modal -->
        <div
          class="flex w-full md:max-w-[500px] md:mx-4 flex-col gap-6 rounded-t-2xl md:rounded-2xl bg-[rgba(0,71,80,0.2)] backdrop-blur-[17px] p-4 md:p-6"
        >
          <!-- Header -->
          <div class="flex items-center gap-6">
            <span class="flex-1 text-lg font-semibold leading-6 uppercase text-[#A3E5D9]">
              ACCOUNT DETAILS
            </span>
            <button
              class="text-white transition-colors hover:text-white/70"
              @click="emit('close')"
            >
              <X class="size-5" :stroke-width="1.5" />
            </button>
          </div>

          <!-- Account Info: Avatar + ID/Currency -->
          <div class="flex items-center gap-4">
            <!-- Avatar -->
            <div class="size-14 shrink-0 overflow-hidden rounded-xl">
              <img
                :src="iconUrl || accountAvatarImg"
                alt="Account"
                class="size-full object-cover"
              />
            </div>

            <!-- ID + Currency -->
            <div class="flex flex-col gap-1">
              <div class="flex items-center gap-0.5">
                <span class="w-[100px] text-sm font-normal leading-[18px] text-[#9FA6B4]">
                  Account ID
                </span>
                <span class="text-sm font-medium leading-[18px] text-[#A3E5D9]">
                  {{ account.login || account.loginSid }}
                </span>
              </div>
              <div class="flex items-center gap-0.5">
                <span class="w-[100px] text-sm font-normal leading-[18px] text-[#9FA6B4]">
                  Currency
                </span>
                <span class="text-sm font-medium leading-[18px] text-[#A3E5D9]">
                  {{ account.currency || 'USD' }}
                </span>
              </div>
            </div>
          </div>

          <!-- Stats -->
          <div class="flex flex-col gap-2">
            <!-- Balance -->
            <div class="flex items-center gap-0.5">
              <span class="flex-1 text-sm font-normal leading-[18px] text-[#9FA6B4]">
                Balance
              </span>
              <span class="text-sm font-normal leading-[18px] text-[#F1F2F4]">
                {{ formatCurrency(account.balance || 0) }}
              </span>
            </div>
            <!-- Equity -->
            <div class="flex items-center gap-0.5">
              <span class="flex-1 text-sm font-normal leading-[18px] text-[#9FA6B4]">
                Equity
              </span>
              <span class="text-sm font-normal leading-[18px] text-[#F1F2F4]">
                {{ formatCurrency(account.equity || 0) }}
              </span>
            </div>
            <!-- Credit Bonus -->
            <div v-if="!isDemoAccount" class="flex items-center gap-0.5">
              <span class="flex-1 text-sm font-normal leading-[18px] text-[#9FA6B4]">
                Credit Bonus
              </span>
              <span class="text-sm font-normal leading-[18px] text-[#F1F2F4]">
                {{ formatCurrency(account.credit || 0) }}
              </span>
            </div>
            <!-- Margin Level -->
            <div class="flex items-center gap-0.5">
              <span class="flex-1 text-sm font-normal leading-[18px] text-[#9FA6B4]">
                Margin Level
              </span>
              <span class="text-sm font-normal leading-[18px] text-[#F1F2F4]">
                {{ formatMarginLevel(account.marginLevel) }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
