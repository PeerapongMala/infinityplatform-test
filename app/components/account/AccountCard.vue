<script setup lang="ts">
import { EllipsisVertical, SquarePen, Trash2, X } from 'lucide-vue-next'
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
  dropUp?: boolean
}

defineProps<AccountCardProps>()

const { t } = useI18n()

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

// Dropdown state — separate for mobile (bottom sheet) vs desktop (dropdown)
const showMobileMenu = ref(false)
const showDesktopMenu = ref(false)
const showMenu = computed(() => showMobileMenu.value || showDesktopMenu.value)
const menuRef = ref<HTMLElement | null>(null)
const menuRefDesktop = ref<HTMLElement | null>(null)
const dotsBtnRef = ref<HTMLElement | null>(null)
const dotsBtnRefDesktop = ref<HTMLElement | null>(null)
const dotsBtnRefTablet = ref<HTMLElement | null>(null)
const menuRefTablet = ref<HTMLElement | null>(null)

// Floating dropdown position (for tablet/desktop Teleport)
const dropdownStyle = ref<{ top: string; left: string }>({ top: '0px', left: '0px' })

const updateDropdownPosition = (btn: HTMLElement | null) => {
  if (!btn) return
  const rect = btn.getBoundingClientRect()
  const menuHeight = 96 // approximate height of dropdown (2 buttons * 40px + padding)
  const spaceBelow = window.innerHeight - rect.bottom
  const spaceAbove = rect.top

  if (spaceBelow >= menuHeight + 8) {
    // Drop down
    dropdownStyle.value = {
      top: `${rect.bottom + 4}px`,
      left: `${rect.right}px`,
    }
  } else if (spaceAbove >= menuHeight + 8) {
    // Drop up
    dropdownStyle.value = {
      top: `${rect.top - menuHeight - 4}px`,
      left: `${rect.right}px`,
    }
  } else {
    // Not enough space either way, default to drop down
    dropdownStyle.value = {
      top: `${rect.bottom + 4}px`,
      left: `${rect.right}px`,
    }
  }
}

const toggleMobileMenu = () => {
  showMobileMenu.value = !showMobileMenu.value
}
const toggleDesktopMenu = (btn: HTMLElement | null) => {
  if (!showDesktopMenu.value) {
    updateDropdownPosition(btn)
  }
  showDesktopMenu.value = !showDesktopMenu.value
}

// Close on outside click
const onClickOutside = (e: MouseEvent) => {
  const target = e.target as Node
  const isInsideMenu = menuRef.value?.contains(target) || menuRefDesktop.value?.contains(target) || menuRefTablet.value?.contains(target)
  const isInsideBtn = dotsBtnRef.value?.contains(target) || dotsBtnRefDesktop.value?.contains(target) || dotsBtnRefTablet.value?.contains(target)
  if (!isInsideMenu && !isInsideBtn) {
    showDesktopMenu.value = false
  }
}

onMounted(() => document.addEventListener('click', onClickOutside))
onUnmounted(() => document.removeEventListener('click', onClickOutside))
</script>

<template>
  <div
    class="flex flex-col gap-3 rounded-2xl xl:rounded-3xl bg-gradient-to-r from-[rgba(19,52,56,0.5)] to-[rgba(35,37,38,0.5)] px-4 py-3 xl:flex-row xl:items-center xl:gap-4"
  >
    <!-- Top row: Avatar + Info + Dots -->
    <div class="flex items-center gap-3 xl:w-[300px] xl:shrink-0 xl:gap-4">
      <!-- Avatar -->
      <div
        class="size-12 xl:size-14 shrink-0 cursor-pointer overflow-hidden rounded-xl"
        @click="emit('select', accountId)"
      >
        <img
          :src="iconUrl || accountAvatarImg"
          alt="Account"
          class="size-full object-cover"
        />
      </div>

      <!-- Info -->
      <div class="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5 xl:gap-1" @click="emit('select', accountId)">
        <span class="text-xs font-normal leading-4 text-[#A3E5D9]">{{ accountId }}</span>
        <span v-if="ownerName" class="text-sm xl:text-base font-medium leading-5 text-white truncate">{{ ownerName }}</span>
        <div class="flex items-center gap-2 text-[10px] leading-[14px]">
          <span class="text-[#9FA6B4]">{{ t('account.card.accountTypeLabel') }}</span>
          <span class="text-[#F1F2F4]">{{ accountTypeLabel || accountType }}</span>
        </div>
      </div>

      <!-- Dots Button (mobile only: bottom sheet) -->
      <div class="relative shrink-0 md:hidden">
        <button
          ref="dotsBtnRef"
          class="rounded-xl p-2 text-white transition-colors hover:bg-white/5"
          @click="toggleMobileMenu"
        >
          <EllipsisVertical class="size-4" :stroke-width="1.5" />
        </button>
        <!-- Mobile Bottom Sheet -->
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
              v-if="showMobileMenu"
              class="fixed inset-0 z-[90] flex items-end justify-center bg-[rgba(29,29,31,0.4)]"
              @click.self="showMobileMenu = false"
            >
              <div
                ref="menuRef"
                class="w-full rounded-t-2xl bg-[rgba(255,255,255,0.1)] backdrop-blur-[20px] p-4 pb-8"
              >
                <!-- Header with X -->
                <div class="flex items-center justify-end mb-4">
                  <button class="text-white/60 hover:text-white" @click="showMobileMenu = false">
                    <X class="size-5" :stroke-width="1.5" />
                  </button>
                </div>
                <!-- Actions -->
                <div class="flex flex-col gap-2">
                  <button
                    class="flex h-12 items-center gap-3 rounded-xl px-4 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                    @click="showMobileMenu = false; emit('edit', accountId)"
                  >
                    <SquarePen class="size-5" :stroke-width="1.5" />
                    {{ t('account.button.edit') }}
                  </button>
                  <button
                    class="flex h-12 items-center gap-3 rounded-xl px-4 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                    @click="showMobileMenu = false; emit('delete', accountId)"
                  >
                    <Trash2 class="size-5" :stroke-width="1.5" />
                    {{ t('account.button.delete') }}
                  </button>
                </div>
              </div>
            </div>
          </Transition>
        </Teleport>
      </div>

      <!-- Dots Button (tablet: dropdown popup via Teleport) -->
      <div class="relative shrink-0 hidden md:block xl:hidden">
        <button
          ref="dotsBtnRefTablet"
          class="rounded-xl p-2 text-white transition-colors hover:bg-white/5"
          @click.stop="toggleDesktopMenu(dotsBtnRefTablet as unknown as HTMLElement | null)"
        >
          <EllipsisVertical class="size-4" :stroke-width="1.5" />
        </button>
      </div>
    </div>

    <!-- Vertical Divider (desktop only) -->
    <div class="hidden xl:block h-[58px] w-px self-center bg-[#A3E5D9]/20" />

    <!-- Amount + Stats -->
    <div
      class="flex min-w-0 flex-1 cursor-pointer flex-col gap-1"
      @click="emit('select', accountId)"
    >
      <span class="text-lg xl:text-base font-semibold leading-6 text-[#A3E5D9]">
        {{ formatCurrency(amount) }}
      </span>
      <div class="flex items-start gap-4 xl:gap-1">
        <div class="flex flex-1 xl:w-[100px] xl:flex-none flex-col gap-0.5">
          <span class="text-[10px] leading-[14px] text-[#9FA6B4]">{{ t('account.card.balance') }}</span>
          <span class="text-xs leading-4 text-[#F1F2F4]">{{ formatCurrency(balance) }}</span>
        </div>
        <div v-if="!isDemoAccount" class="flex flex-1 xl:w-[100px] xl:flex-none flex-col gap-0.5">
          <span class="text-[10px] leading-[14px] text-[#9FA6B4]">{{ t('account.card.creditBonus') }}</span>
          <span class="text-xs leading-4 text-[#F1F2F4]">{{ formatCurrency(creditBonus) }}</span>
        </div>
        <div class="flex flex-1 xl:w-[100px] xl:flex-none flex-col gap-0.5">
          <span class="text-[10px] leading-[14px] text-[#9FA6B4]">{{ t('account.card.leverage') }}</span>
          <span class="text-xs leading-4 text-[#F1F2F4]">{{ leverage }}</span>
        </div>
      </div>
    </div>

    <!-- Action Buttons (mobile: full-width row, desktop: right side) -->
    <div class="relative flex shrink-0 items-center gap-2 xl:gap-3">
      <template v-if="!isDemoAccount">
        <button
          class="h-9 xl:h-10 flex-1 xl:flex-none rounded-lg xl:rounded-xl border border-[#A3E5D9] px-3 xl:px-4 text-xs xl:text-sm font-semibold text-white transition-colors hover:bg-[#A3E5D9]/10"
          @click="emit('deposit', accountId)"
        >
          {{ t('account.card.deposit') }}
        </button>
        <button
          class="h-9 xl:h-10 flex-1 xl:flex-none rounded-lg xl:rounded-xl border border-[#A3E5D9] px-3 xl:px-4 text-xs xl:text-sm font-semibold text-white transition-colors hover:bg-[#A3E5D9]/10"
          @click="emit('withdraw', accountId)"
        >
          {{ t('account.card.withdraw') }}
        </button>
        <button
          class="h-9 xl:h-10 flex-1 xl:flex-none rounded-lg xl:rounded-xl border border-[#A3E5D9] px-3 xl:px-4 text-xs xl:text-sm font-semibold text-white transition-colors hover:bg-[#A3E5D9]/10"
          @click="emit('transfer', accountId)"
        >
          {{ t('account.card.transfer') }}
        </button>
      </template>

      <!-- Dots Button (desktop only via Teleport) -->
      <div class="relative hidden xl:block">
        <button
          ref="dotsBtnRefDesktop"
          class="rounded-xl p-[10px] text-white transition-colors hover:bg-white/5"
          @click.stop="toggleDesktopMenu(dotsBtnRefDesktop as unknown as HTMLElement | null)"
        >
          <EllipsisVertical class="size-4" :stroke-width="1.5" />
        </button>
      </div>
    </div>

    <!-- Shared Teleport Dropdown for Tablet & Desktop -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition duration-150 ease-out"
        enter-from-class="opacity-0 scale-95"
        enter-to-class="opacity-100 scale-100"
        leave-active-class="transition duration-100 ease-in"
        leave-from-class="opacity-100 scale-100"
        leave-to-class="opacity-0 scale-95"
      >
        <div
          v-if="showDesktopMenu"
          ref="menuRefDesktop"
          class="fixed z-[90] flex w-auto flex-col gap-1 rounded-2xl bg-white/10 border border-cnx-card-border p-1 shadow-[0px_4px_10px_0px_rgba(255,255,255,0.1)] backdrop-blur-[20px] origin-top-right"
          :style="{ top: dropdownStyle.top, left: dropdownStyle.left, transform: 'translateX(-100%)' }"
        >
          <button
            class="hidden md:flex h-10 items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            @click="showDesktopMenu = false; emit('edit', accountId)"
          >
            <SquarePen class="size-4" :stroke-width="1.5" />
            {{ t('account.button.edit') }}
          </button>
          <button
            class="hidden md:flex h-10 items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            @click="showDesktopMenu = false; emit('delete', accountId)"
          >
            <Trash2 class="size-4" :stroke-width="1.5" />
            {{ t('account.button.delete') }}
          </button>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
