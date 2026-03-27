<script setup lang="ts">
import { Menu } from 'lucide-vue-next'
import defaultAvatar from '~/assets/images/user-avatar.jpg'
import headIcon from '~/assets/images/head-icon.png'

const { logout } = useAuth()
const { toggle, isCollapsed } = useSidebar()

interface Props {
  username?: string
  userId?: string
  avatarUrl?: string
  notificationCount?: number
}

withDefaults(defineProps<Props>(), {
  username: 'Philip Rosenbaum',
  userId: '26345',
  notificationCount: 0,
})
</script>

<template>
  <header
    class="fixed top-0 left-0 z-40 flex h-16 w-full items-center justify-between bg-gradient-to-b from-cnx-header-start to-cnx-header-end px-4 py-3 transition-all duration-300 md:px-6"
    :class="isCollapsed ? 'md:left-[68px] md:w-[calc(100%-68px)]' : 'md:left-[236px] md:w-[calc(100%-236px)]'"
  >
    <!-- Left: Hamburger (mobile only) -->
    <div class="flex items-center">
      <!-- Hamburger - mobile only -->
      <button
        class="mr-3 text-white md:hidden"
        @click="toggle"
      >
        <Menu class="size-6" :stroke-width="1.5" />
      </button>
    </div>

    <!-- Center: Logo (mobile only) -->
    <NuxtLink to="/" class="absolute left-1/2 -translate-x-1/2 md:hidden">
      <img
        src="~/assets/images/connext-logo.png"
        alt="CONNEXT"
        class="h-6 w-[135px] object-contain"
      />
    </NuxtLink>

    <!-- Right Section -->
    <div class="flex items-center gap-6">
      <!-- Profile Pill - desktop only -->
      <div class="hidden items-center gap-2 rounded-full px-1 md:flex">
        <div class="flex items-center gap-2">
          <!-- Avatar -->
          <div class="size-8 shrink-0 overflow-hidden rounded-full">
            <img
              :src="avatarUrl || defaultAvatar"
              :alt="username"
              class="size-full object-cover"
            />
          </div>
          <!-- Name & ID (hidden on mobile) -->
          <div class="hidden flex-col items-start justify-center md:flex">
            <span class="text-xs font-medium leading-4 text-white">
              {{ username }}
            </span>
            <span class="text-[10px] font-normal leading-[14px] text-white">
              ID : {{ userId }}
            </span>
          </div>
        </div>
        <!-- Trading Badge (hidden on mobile) -->
        <div class="hidden size-8 shrink-0 md:block">
          <img
            :src="headIcon"
            alt=""
            class="size-full object-cover"
          />
        </div>
      </div>

      <!-- Action Icons -->
      <div class="flex items-center gap-2 md:gap-4">
        <!-- Notification Bell -->
        <button
          class="relative p-[10px] text-white transition-colors hover:text-white/80"
        >
          <IconsHeaderBellIcon class="size-4" />
          <span
            v-if="notificationCount > 0"
            class="absolute right-[7px] top-[5px] flex items-center justify-center rounded-full bg-[#FF4E45] px-1 py-[2px] text-[8px] font-semibold leading-none text-white"
          >
            {{ notificationCount > 99 ? '99+' : notificationCount }}
          </span>
        </button>

        <!-- Messages - desktop only -->
        <button
          class="hidden rounded-xl p-[10px] text-white transition-colors hover:text-white/80 md:block"
        >
          <IconsHeaderMailIcon class="size-4" />
        </button>

        <!-- Logout - desktop only -->
        <button
          class="hidden rounded-xl p-[10px] text-white transition-colors hover:text-white/80 md:block"
          @click="logout"
        >
          <IconsHeaderLogoutIcon class="size-4" />
        </button>
      </div>
    </div>
  </header>
</template>
