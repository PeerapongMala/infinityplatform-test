<script setup lang="ts">
import {
  ChevronDown,
  ChevronsLeft,
  X,
  Home,
  User,
  Wallet,
  Banknote,
  Gift,
  Trophy,
  BarChart3,
  Download,
  Users,
  CircleHelp,
} from "lucide-vue-next";
import type { Component } from "vue";
import connextLogo from "~/assets/images/connext-logo.png";
import defaultAvatar from "~/assets/images/user-avatar.jpg";

interface MenuItem {
  label: string;
  icon: Component;
  to?: string;
  children?: { label: string; to?: string }[];
}

type MenuGroup = MenuItem[];

const menuGroups: MenuGroup[] = [
  // Group 1
  [
    { label: "Home", icon: Home, to: "/dashboard" },
    {
      label: "Profile",
      icon: User,
      children: [
        { label: "Profile", to: "/profile" },
        { label: "Upload Document", to: "/profile/documents" },
        { label: "My Agreement", to: "/profile/my-agreement" },
        { label: "Two-Factor Authentication", to: "/profile/two-factor-authentication" },
      ],
    },
    {
      label: "Account",
      icon: Wallet,
      children: [
        { label: "Account Summary", to: "/account/summary" },
        { label: "Open Demo Account", to: "/account/open-demo" },
        { label: "Open Live Account", to: "/account/open-live" },
      ],
    },
    {
      label: "Funds",
      icon: Banknote,
      children: [
        { label: "Deposit", to: "/funds/deposit" },
        { label: "Withdrawal", to: "/funds/withdraw" },
        { label: "Transfer Funds", to: "/funds/transfer" },
        { label: "Transaction History", to: "/funds/history" },
        { label: "Payment Details", to: "/profile/documents?tab=payment" },
      ],
    },
  ],
  // Group 2
  [
    {
      label: "Promotion",
      icon: Gift,
      children: [{ label: "Promotions" }],
    },
    {
      label: "Challenge",
      icon: Trophy,
      children: [{ label: "Challenges" }],
    },
  ],
  // Group 3
  [
    { label: "Trading Tools", icon: BarChart3 },
    { label: "Downloads", icon: Download, to: "/downloads" },
    {
      label: "IB Menu",
      icon: Users,
      children: [{ label: "IB Dashboard" }],
    },
    { label: "Help Center", icon: CircleHelp },
  ],
];

// Track expanded sections
const expandedSections = ref<Set<string>>(new Set(["Account"]));

const toggleSection = (label: string) => {
  if (expandedSections.value.has(label)) {
    expandedSections.value.delete(label);
  } else {
    expandedSections.value.add(label);
  }
};

const isExpanded = (label: string) => expandedSections.value.has(label);

// Sidebar state
const { isOpen, isCollapsed, close, toggleCollapse } = useSidebar();
const { logout } = useAuth();
const { user } = useProfile();

// Get current route for active state
const route = useRoute();

// Auto-close sidebar on route change (mobile)
watch(() => route.path, () => {
  close();
});

const isActive = (to: string | undefined) => {
  if (!to) return false
  if (to.includes('?')) {
    const [path, query] = to.split('?')
    const [key, value] = query.split('=')
    return route.path === path && route.query[key] === value
  }
  return route.path === to
}

const isGroupActive = (item: MenuItem) => {
  if (item.to) return isActive(item.to);
  return (
    item.children?.some((child) => child.to && isActive(child.to)) ?? false
  );
};

// Lock body scroll when drawer open
watch(isOpen, (open) => {
  if (import.meta.client) {
    document.body.style.overflow = open ? 'hidden' : '';
  }
});
</script>

<template>
  <!-- Desktop Sidebar -->
  <aside
    class="fixed top-0 left-0 z-50 h-screen flex-col bg-gradient-to-b from-[#4D5456] to-[#1a1f20] shadow-[5px_0px_10px_0px_rgba(0,0,0,0.1)] transition-all duration-300 ease-out md:flex md:translate-x-0"
    :class="[
      isOpen ? 'flex translate-x-0' : '-translate-x-full md:translate-x-0',
      isCollapsed ? 'w-[68px]' : 'w-[236px]',
    ]"
  >
    <!-- Logo + Collapse Button (ตาม Figma node I8255:87846;60:106692) -->
    <div class="flex shrink-0 items-center justify-between px-4 py-5">
      <NuxtLink to="/" class="flex items-center" :class="isCollapsed ? 'hidden' : ''">
        <img
          :src="connextLogo"
          alt="CONNEXT"
          class="h-6 w-[135px] object-contain"
        />
      </NuxtLink>
      <button
        type="button"
        class="flex size-6 shrink-0 items-center justify-center rounded-full bg-[rgba(163,229,217,0.2)] text-white/80 transition-colors hover:bg-[rgba(163,229,217,0.3)] hover:text-white"
        @click="isOpen ? close() : toggleCollapse()"
      >
        <ChevronsLeft class="size-4 transition-transform duration-300" :class="isCollapsed ? 'rotate-180' : ''" :stroke-width="2" />
      </button>
    </div>

    <!-- Navigation -->
    <nav class="flex-1 overflow-y-auto scrollbar-sidebar-auto" :class="isCollapsed ? 'px-2' : 'px-3'">
      <template v-for="(group, groupIndex) in menuGroups" :key="groupIndex">
        <div
          v-if="groupIndex > 0"
          class="my-2 border-t border-[rgba(163,229,217,0.2)]"
        />
        <ul class="space-y-0.5">
          <li v-for="item in group" :key="item.label">
            <NuxtLink
              v-if="item.to && !item.children"
              :to="item.to"
              class="group relative flex items-center rounded-lg p-2 text-sm font-medium text-white transition-colors hover:bg-white/5"
              :class="[
                { 'text-cnx-primary-light': isActive(item.to) },
                isCollapsed ? 'justify-center' : 'gap-2',
              ]"
              :title="isCollapsed ? item.label : undefined"
            >
              <component :is="item.icon" class="size-4 shrink-0" :stroke-width="1.5" />
              <span v-if="!isCollapsed">{{ item.label }}</span>
            </NuxtLink>
            <span
              v-else-if="!item.to && !item.children"
              class="flex items-center rounded-lg p-2 text-sm font-medium text-white/40 cursor-default"
              :class="isCollapsed ? 'justify-center' : 'gap-2'"
              :title="isCollapsed ? item.label : undefined"
            >
              <component :is="item.icon" class="size-4 shrink-0" :stroke-width="1.5" />
              <span v-if="!isCollapsed">{{ item.label }}</span>
            </span>
            <template v-else>
              <button
                class="group relative flex w-full items-center rounded-lg p-2 text-sm font-medium text-white transition-colors hover:bg-white/5"
                :class="[
                  { 'text-cnx-primary-light': isGroupActive(item) },
                  isCollapsed ? 'justify-center' : 'gap-2',
                ]"
                :title="isCollapsed ? item.label : undefined"
                @click="isCollapsed ? toggleCollapse() : toggleSection(item.label)"
              >
                <component :is="item.icon" class="size-4 shrink-0" :stroke-width="1.5" />
                <span v-if="!isCollapsed" class="flex-1 text-left">{{ item.label }}</span>
                <ChevronDown
                  v-if="!isCollapsed"
                  class="size-4 shrink-0 transition-transform duration-200"
                  :class="{ 'rotate-180': isExpanded(item.label) }"
                  :stroke-width="1.5"
                />
              </button>
              <Transition
                enter-active-class="transition-all duration-200 ease-out"
                leave-active-class="transition-all duration-200 ease-in"
                enter-from-class="opacity-0 max-h-0"
                enter-to-class="opacity-100 max-h-[500px]"
                leave-from-class="opacity-100 max-h-[500px]"
                leave-to-class="opacity-0 max-h-0"
              >
                <ul v-show="isExpanded(item.label) && !isCollapsed" class="overflow-hidden">
                  <li v-for="child in item.children" :key="child.label">
                    <NuxtLink
                      v-if="child.to"
                      :to="child.to"
                      class="relative flex items-center py-1.5 pl-8 pr-2 text-sm transition-colors"
                      :class="[
                        isActive(child.to)
                          ? 'font-medium text-white'
                          : 'text-white/70 hover:text-white',
                      ]"
                    >
                      <Transition
                        enter-active-class="transition-all duration-200 ease-out"
                        leave-active-class="transition-all duration-150 ease-in"
                        enter-from-class="opacity-0 scale-y-0"
                        enter-to-class="opacity-100 scale-y-100"
                        leave-from-class="opacity-100 scale-y-100"
                        leave-to-class="opacity-0 scale-y-0"
                      >
                        <div
                          v-if="isActive(child.to)"
                          class="absolute left-[3px] top-0 z-10 h-full w-[12px] origin-top rounded-l-[19.5px] bg-cnx-primary-light"
                        />
                      </Transition>
                      <Transition
                        enter-active-class="transition-all duration-200 ease-out"
                        leave-active-class="transition-all duration-150 ease-in"
                        enter-from-class="opacity-0 -translate-x-2"
                        enter-to-class="opacity-100 translate-x-0"
                        leave-from-class="opacity-100 translate-x-0"
                        leave-to-class="opacity-0 -translate-x-2"
                      >
                        <div
                          v-if="isActive(child.to)"
                          class="absolute inset-0 -left-3 rounded-r-lg bg-gradient-to-r from-[rgba(26,26,26,0.4)] via-[rgba(255,249,249,0.5)] to-transparent backdrop-blur-[20px]"
                        />
                      </Transition>
                      <span class="relative">{{ child.label }}</span>
                    </NuxtLink>
                    <span
                      v-else
                      class="relative flex cursor-default items-center py-1.5 pl-8 pr-2 text-sm text-white/40"
                    >
                      {{ child.label }}
                    </span>
                  </li>
                </ul>
              </Transition>
            </template>
          </li>
        </ul>
      </template>
    </nav>
  </aside>

  <!-- Mobile Drawer -->
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-300"
      leave-active-class="transition-opacity duration-200"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isOpen"
        class="fixed inset-0 z-[55] bg-black/50 md:hidden"
        @click="close"
      />
    </Transition>

    <Transition
      enter-active-class="transition-transform duration-300 ease-out"
      leave-active-class="transition-transform duration-200 ease-in"
      enter-from-class="-translate-x-full"
      enter-to-class="translate-x-0"
      leave-from-class="translate-x-0"
      leave-to-class="-translate-x-full"
    >
      <aside
        v-if="isOpen"
        class="fixed top-0 left-0 z-[60] flex h-screen w-[280px] flex-col bg-gradient-to-b from-[#4D5456] to-[#1a1f20] md:hidden"
      >
        <!-- Header (ตาม Figma Mobile node I8255:93154;201:2054) -->
        <div class="flex shrink-0 items-center justify-between px-4 py-3">
          <NuxtLink to="/" class="flex items-center" @click="close">
            <img
              :src="connextLogo"
              alt="CONNEXT"
              class="h-5 w-[113px] object-contain"
            />
          </NuxtLink>
          <button
            class="flex shrink-0 items-center justify-center rounded-[12px] p-2.5 text-white transition-colors hover:bg-white/5"
            @click="close"
          >
            <ChevronsLeft class="size-5" :stroke-width="1.5" />
          </button>
        </div>

        <!-- Navigation -->
        <nav class="flex-1 overflow-y-auto px-3 scrollbar-sidebar-auto">
          <template v-for="(group, groupIndex) in menuGroups" :key="'m-' + groupIndex">
            <div
              v-if="groupIndex > 0"
              class="my-2 border-t border-[rgba(163,229,217,0.2)]"
            />
            <ul class="space-y-0.5">
              <li v-for="item in group" :key="'m-' + item.label">
                <NuxtLink
                  v-if="item.to && !item.children"
                  :to="item.to"
                  class="group relative flex items-center gap-2 rounded-lg p-2 text-sm font-medium text-white transition-colors hover:bg-white/5"
                  :class="{ 'text-cnx-primary-light': isActive(item.to) }"
                  @click="close"
                >
                  <component :is="item.icon" class="size-4 shrink-0" :stroke-width="1.5" />
                  <span>{{ item.label }}</span>
                </NuxtLink>
                <span
                  v-else-if="!item.to && !item.children"
                  class="flex items-center gap-2 rounded-lg p-2 text-sm font-medium text-white/40 cursor-default"
                >
                  <component :is="item.icon" class="size-4 shrink-0" :stroke-width="1.5" />
                  <span>{{ item.label }}</span>
                </span>
                <template v-else>
                  <button
                    class="group relative flex w-full items-center gap-2 rounded-lg p-2 text-sm font-medium text-white transition-colors hover:bg-white/5"
                    :class="{ 'text-cnx-primary-light': isGroupActive(item) }"
                    @click="toggleSection(item.label)"
                  >
                    <component :is="item.icon" class="size-4 shrink-0" :stroke-width="1.5" />
                    <span class="flex-1 text-left">{{ item.label }}</span>
                    <ChevronDown
                      class="size-4 shrink-0 transition-transform duration-200"
                      :class="{ 'rotate-180': isExpanded(item.label) }"
                      :stroke-width="1.5"
                    />
                  </button>
                  <ul v-show="isExpanded(item.label)" class="overflow-hidden">
                    <li v-for="child in item.children" :key="'m-' + child.label">
                      <NuxtLink
                        v-if="child.to"
                        :to="child.to"
                        class="relative flex items-center py-1.5 pl-8 pr-2 text-sm transition-colors"
                        :class="[
                          isActive(child.to)
                            ? 'font-medium text-white'
                            : 'text-white/70 hover:text-white',
                        ]"
                        @click="close"
                      >
                        <div
                          v-if="isActive(child.to)"
                          class="absolute left-[3px] top-0 z-10 h-full w-[12px] origin-top rounded-l-[19.5px] bg-cnx-primary-light"
                        />
                        <div
                          v-if="isActive(child.to)"
                          class="absolute inset-0 -left-3 rounded-r-lg bg-gradient-to-r from-[rgba(26,26,26,0.4)] via-[rgba(255,249,249,0.5)] to-transparent backdrop-blur-[20px]"
                        />
                        <span class="relative">{{ child.label }}</span>
                      </NuxtLink>
                      <span
                        v-else
                        class="relative flex cursor-default items-center py-1.5 pl-8 pr-2 text-sm text-white/40"
                      >
                        {{ child.label }}
                      </span>
                    </li>
                  </ul>
                </template>
              </li>
            </ul>
          </template>
        </nav>

        <!-- Footer: User info -->
        <div class="border-t border-cnx-gray/20 bg-cnx-dark px-4 py-4">
          <div class="flex items-center gap-3">
            <div class="size-10 shrink-0 overflow-hidden rounded-full">
              <img
                :src="defaultAvatar"
                alt="avatar"
                class="size-full object-cover"
              />
            </div>
            <div class="flex-1 min-w-0">
              <p class="truncate text-sm font-medium text-white">
                {{ user?.firstName }} {{ user?.lastName }}
              </p>
              <p class="text-xs text-cnx-gray-light">
                ID : {{ user?.cid && user.cid !== 0 ? user.cid : user?.id }}
              </p>
            </div>
          </div>
          <div class="mt-3 flex items-center gap-3">
            <button class="rounded-lg p-2 text-white transition-colors hover:bg-white/10">
              <IconsHeaderBellIcon class="size-4" />
            </button>
            <button class="rounded-lg p-2 text-white transition-colors hover:bg-white/10">
              <IconsHeaderMailIcon class="size-4" />
            </button>
            <button
              class="ml-auto rounded-lg p-2 text-white transition-colors hover:bg-white/10"
              @click="logout"
            >
              <IconsHeaderLogoutIcon class="size-4" />
            </button>
          </div>
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>
