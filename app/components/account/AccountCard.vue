<script setup lang="ts">
import { EllipsisVertical, SquarePen, Trash2 } from 'lucide-vue-next'
import accountAvatarImg from '~/assets/images/account-avatar.png'

export interface AccountCardProps {
  accountId: string
  ownerName?: string
  amount: number
  accountType: string
  accountTypeLabel?: string
  balance: number
  creditBonus: number
  leverage: string
  iconUrl?: string
  isDemoAccount?: boolean
}

defineProps<AccountCardProps>()

const emit = defineEmits<{
  select: [accountId: string]
  deposit: [accountId: string]
  withdraw: [accountId: string]
  transfer: [accountId: string]
  edit: [accountId: string]
  delete: [accountId: string]
}>()

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(value)
}

// Dropdown state
const showMenu = ref(false)
const menuRef = ref<HTMLElement | null>(null)
const menuRefDesktop = ref<HTMLElement | null>(null)
const dotsBtnRef = ref<HTMLElement | null>(null)
const dotsBtnRefDesktop = ref<HTMLElement | null>(null)

const toggleMenu = () => {
  showMenu.value = !showMenu.value
}

// Close on outside click
const onClickOutside = (e: MouseEvent) => {
  const target = e.target as Node
  const isInsideMenu = menuRef.value?.contains(target) || menuRefDesktop.value?.contains(target)
  const isInsideBtn = dotsBtnRef.value?.contains(target) || dotsBtnRefDesktop.value?.contains(target)
  if (!isInsideMenu && !isInsideBtn) {
    showMenu.value = false
  }
}

onMounted(() => document.addEventListener('click', onClickOutside))
onUnmounted(() => document.removeEventListener('click', onClickOutside))
</script>

<template>
  <div
    class="flex flex-col gap-3 rounded-2xl lg:rounded-3xl bg-gradient-to-r from-[rgba(19,52,56,0.5)] to-[rgba(35,37,38,0.5)] px-4 py-3 lg:flex-row lg:items-center lg:gap-4"
  >
    <!-- Top row: Avatar + Info + Dots -->
    <div class="flex items-center gap-3 lg:w-[300px] lg:shrink-0 lg:gap-4">
      <!-- Avatar -->
      <div
        class="size-12 lg:size-14 shrink-0 cursor-pointer overflow-hidden rounded-xl"
        @click="emit('select', accountId)"
      >
        <img
          :src="iconUrl || accountAvatarImg"
          alt="Account"
          class="size-full object-cover"
        />
      </div>

      <!-- Info -->
      <div class="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5 lg:gap-1" @click="emit('select', accountId)">
        <span class="text-xs font-normal leading-4 text-[#A3E5D9]">{{ accountId }}</span>
        <span v-if="ownerName" class="text-sm lg:text-base font-medium leading-5 text-white truncate">{{ ownerName }}</span>
        <div class="flex items-center gap-2 text-[10px] leading-[14px]">
          <span class="text-[#9FA6B4]">Account type :</span>
          <span class="text-[#F1F2F4]">{{ accountTypeLabel || accountType }}</span>
        </div>
      </div>

      <!-- Dots Button (mobile: in top row) -->
      <div class="relative shrink-0 lg:hidden">
        <button
          ref="dotsBtnRef"
          class="rounded-xl p-2 text-white transition-colors hover:bg-white/5"
          @click="toggleMenu"
        >
          <EllipsisVertical class="size-4" :stroke-width="1.5" />
        </button>
        <!-- Mobile Dropdown -->
        <Transition
          enter-active-class="transition duration-150 ease-out"
          enter-from-class="opacity-0 scale-95"
          enter-to-class="opacity-100 scale-100"
          leave-active-class="transition duration-100 ease-in"
          leave-from-class="opacity-100 scale-100"
          leave-to-class="opacity-0 scale-95"
        >
          <div
            v-if="showMenu"
            ref="menuRef"
            class="absolute right-0 top-full z-50 mt-1 flex w-auto origin-top-right flex-col gap-1 rounded-2xl bg-white/10 border border-[#002F35] p-1 shadow-[0px_4px_10px_0px_rgba(255,255,255,0.1)] backdrop-blur-[20px]"
          >
            <button
              class="flex h-10 items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              @click="showMenu = false; emit('edit', accountId)"
            >
              <SquarePen class="size-4" :stroke-width="1.5" />
              Edit
            </button>
            <button
              class="flex h-10 items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              @click="showMenu = false; emit('delete', accountId)"
            >
              <Trash2 class="size-4" :stroke-width="1.5" />
              Delete
            </button>
          </div>
        </Transition>
      </div>
    </div>

    <!-- Vertical Divider (desktop only) -->
    <div class="hidden lg:block h-[58px] w-px self-center bg-[#A3E5D9]/20" />

    <!-- Amount + Stats -->
    <div
      class="flex min-w-0 flex-1 cursor-pointer flex-col gap-1"
      @click="emit('select', accountId)"
    >
      <span class="text-lg lg:text-base font-semibold leading-6 text-[#A3E5D9]">
        {{ formatCurrency(amount) }}
      </span>
      <div class="flex items-start gap-4 lg:gap-1">
        <div class="flex flex-1 lg:w-[100px] lg:flex-none flex-col gap-0.5">
          <span class="text-[10px] leading-[14px] text-[#9FA6B4]">Balance</span>
          <span class="text-xs leading-4 text-[#F1F2F4]">{{ formatCurrency(balance) }}</span>
        </div>
        <div v-if="!isDemoAccount" class="flex flex-1 lg:w-[100px] lg:flex-none flex-col gap-0.5">
          <span class="text-[10px] leading-[14px] text-[#9FA6B4]">Credit Bonus</span>
          <span class="text-xs leading-4 text-[#F1F2F4]">{{ formatCurrency(creditBonus) }}</span>
        </div>
        <div class="flex flex-1 lg:w-[100px] lg:flex-none flex-col gap-0.5">
          <span class="text-[10px] leading-[14px] text-[#9FA6B4]">Leverage</span>
          <span class="text-xs leading-4 text-[#F1F2F4]">{{ leverage }}</span>
        </div>
      </div>
    </div>

    <!-- Action Buttons (mobile: full-width row, desktop: right side) -->
    <div class="relative flex shrink-0 items-center gap-2 lg:gap-3">
      <template v-if="!isDemoAccount">
        <button
          class="h-9 lg:h-10 flex-1 lg:flex-none rounded-lg lg:rounded-xl border border-[#A3E5D9] px-3 lg:px-4 text-xs lg:text-sm font-semibold text-white transition-colors hover:bg-[#A3E5D9]/10"
          @click="emit('deposit', accountId)"
        >
          Deposit
        </button>
        <button
          class="h-9 lg:h-10 flex-1 lg:flex-none rounded-lg lg:rounded-xl border border-[#A3E5D9] px-3 lg:px-4 text-xs lg:text-sm font-semibold text-white transition-colors hover:bg-[#A3E5D9]/10"
          @click="emit('withdraw', accountId)"
        >
          Withdraw
        </button>
        <button
          class="h-9 lg:h-10 flex-1 lg:flex-none rounded-lg lg:rounded-xl border border-[#A3E5D9] px-3 lg:px-4 text-xs lg:text-sm font-semibold text-white transition-colors hover:bg-[#A3E5D9]/10"
          @click="emit('transfer', accountId)"
        >
          Transfer
        </button>
      </template>

      <!-- Dots Button (desktop only) -->
      <div class="relative hidden lg:block">
        <button
          ref="dotsBtnRefDesktop"
          class="rounded-xl p-[10px] text-white transition-colors hover:bg-white/5"
          @click="toggleMenu"
        >
          <EllipsisVertical class="size-4" :stroke-width="1.5" />
        </button>
        <!-- Desktop Dropdown -->
        <Transition
          enter-active-class="transition duration-150 ease-out"
          enter-from-class="opacity-0 scale-95"
          enter-to-class="opacity-100 scale-100"
          leave-active-class="transition duration-100 ease-in"
          leave-from-class="opacity-100 scale-100"
          leave-to-class="opacity-0 scale-95"
        >
          <div
            v-if="showMenu"
            ref="menuRefDesktop"
            class="absolute right-0 top-full z-50 mt-1 flex w-auto origin-top-right flex-col gap-1 rounded-2xl bg-white/10 border border-[#002F35] p-1 shadow-[0px_4px_10px_0px_rgba(255,255,255,0.1)] backdrop-blur-[20px]"
          >
            <button
              class="flex h-10 items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              @click="showMenu = false; emit('edit', accountId)"
            >
              <SquarePen class="size-4" :stroke-width="1.5" />
              Edit
            </button>
            <button
              class="flex h-10 items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              @click="showMenu = false; emit('delete', accountId)"
            >
              <Trash2 class="size-4" :stroke-width="1.5" />
              Delete
            </button>
          </div>
        </Transition>
      </div>
    </div>
  </div>
</template>
