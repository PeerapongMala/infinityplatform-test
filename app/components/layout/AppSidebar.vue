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
import { ShieldAlert } from "lucide-vue-next";
import type { Component } from "vue";
import connextLogo from "~/assets/images/connext-logo.png";
import defaultAvatar from "~/assets/images/user-avatar.jpg";

interface MenuChild {
  label: string;
  to?: string;
  hidden?: boolean;
}

interface MenuItem {
  key: string;
  label: string;
  icon: Component;
  to?: string;
  children?: MenuChild[];
}

type MenuGroup = MenuItem[];

const { t } = useI18n()
const { authFetch } = useAuthFetch()
const { profileExtended, isKycApproved, user: profileUser } = useProfile()
const { hasDocumentsForAccept, fetchDocuments: fetchDocsForAccept } = useCompanyDocuments()

// Blocker state — disable sidebar links when blocked
const hasBlocker = computed(() => {
  const blockers = profileExtended.value?.blockers
  return blockers?.hasCompanyDocumentBlockers === true ||
    (blockers?.hasUploadConfigBlockers === true && (blockers?.uploadConfigBlockers?.length ?? 0) > 0)
})

// Not verified state — block Home (dashboard) when isVerified is false
const isNotVerified = computed(() => profileUser.value?.isVerified === false)

const allowedWhenBlocked = [
  '/profile/questionnaire',
  '/profile/accept-documents',
  '/profile/two-factor-authentication',
  '/dashboard',
]

function isBlocked(to?: string): boolean {
  if (!to) return false
  // Not verified → block /dashboard
  if (isNotVerified.value && (to === '/dashboard' || to.startsWith('/dashboard/'))) return true
  // Blocker state → block everything except allowed paths
  if (!hasBlocker.value) return false
  return !allowedWhenBlocked.some(p => to === p || to.startsWith(p + '/'))
}

// Popup for not verified
const showNotVerifiedPopup = ref(false)

function handleBlockedClick(to?: string) {
  if (to && isNotVerified.value && (to === '/dashboard' || to.startsWith('/dashboard/'))) {
    showNotVerifiedPopup.value = true
  }
}

// Fetch menu API to check which items backend enables for this user
const apiMenuNames = ref<Set<string>>(new Set())

onMounted(async () => {
  try {
    const result = await authFetch<{ menu?: { children?: Array<{ name?: string; children?: unknown[] }> } }>('/client-api/menu')
    const names = new Set<string>()
    function walk(items: any[]) {
      for (const item of items) {
        if (item.name) names.add(item.name)
        if (item.children?.length) walk(item.children)
      }
    }
    walk(result?.menu?.children || [])
    apiMenuNames.value = names
  }
  catch {
    // menu not available — show default items
  }

  // Fetch company documents to check if Accept Documents link should show
  fetchDocsForAccept().catch(() => {})
})

// Hardcoded menu with our labels — API controls show/hide for dynamic items
const menuGroups = computed<MenuGroup[]>(() => [
  // Group 1
  [
    { key: "home", label: t('sidebar.home'), icon: Home, to: "/dashboard" },
    {
      key: "profile",
      label: t('sidebar.profile'),
      icon: User,
      children: [
        { label: t('sidebar.profileMenu'), to: "/profile" },
        { label: t('sidebar.acceptDocuments'), to: "/profile/accept-documents", hidden: !hasDocumentsForAccept.value },
        { label: t('sidebar.uploadDocument'), to: "/profile/documents" },
        { label: t('sidebar.sumsubVerification'), to: isKycApproved.value ? "/profile/sumsub-verification-level2" : "/profile/sumsub-verification", hidden: !apiMenuNames.value.has('kyc_cabinet_sum_sub_widget_item') },
        { label: t('sidebar.myAgreement'), to: "/profile/my-agreement" },
        { label: t('sidebar.messages'), to: "/profile/messages" },
        { label: t('sidebar.security'), to: "/profile/two-factor-authentication" },
        { label: t('sidebar.questionnaire'), to: "/profile/questionnaire", hidden: !apiMenuNames.value.has('Questionnaire') },
      ],
    },
    {
      key: "account",
      label: t('sidebar.account'),
      icon: Wallet,
      children: [
        { label: t('sidebar.accountSummary'), to: "/account/summary" },
        { label: t('sidebar.openDemoAccount'), to: "/account/open-demo" },
        { label: t('sidebar.openLiveAccount'), to: "/account/open-live" },
      ],
    },
    {
      key: "funds",
      label: t('sidebar.funds'),
      icon: Banknote,
      children: [
        { label: t('sidebar.deposit'), to: "/funds/deposit" },
        { label: t('sidebar.withdrawal'), to: "/funds/withdraw" },
        { label: t('sidebar.transferFunds'), to: "/funds/transfer" },
        { label: t('sidebar.transactionHistory'), to: "/funds/history" },
        { label: t('sidebar.paymentDetails'), to: "/profile/documents?tab=payment" },
      ],
    },
  ],
  // Group 2
  [
    {
      key: "promotion",
      label: t('sidebar.promotion'),
      icon: Gift,
      children: [{ label: t('sidebar.promotions'), to: "/promotion" }],
    },
    {
      key: "challenge",
      label: t('sidebar.challenge'),
      icon: Trophy,
      children: [{ label: t('sidebar.challenges'), to: "/challenge" }],
    },
  ],
  // Group 3
  [
    { key: "tradingTools", label: t('sidebar.tradingTools'), icon: BarChart3 },
    { key: "downloads", label: t('sidebar.downloads'), icon: Download, to: "/downloads" },
    {
      key: "ibMenu",
      label: t('sidebar.ibMenu'),
      icon: Users,
      children: [{ label: t('sidebar.ibDashboard'), to: "/ib/dashboard" }],
    },
    { key: "helpCenter", label: t('sidebar.helpCenter'), icon: CircleHelp },
  ],
])

// Track expanded sections by stable key (not translated label)
const expandedSections = ref<Set<string>>(new Set(["account"]));

const toggleSection = (key: string) => {
  if (expandedSections.value.has(key)) {
    expandedSections.value.delete(key);
  } else {
    expandedSections.value.add(key);
  }
};

const isExpanded = (key: string) => expandedSections.value.has(key);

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
    const [key, value] = (query ?? '').split('=')
    return route.path === path && key && route.query[key] === value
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
          <li v-for="item in group" :key="item.key">
            <NuxtLink
              v-if="item.to && !item.children && !isBlocked(item.to)"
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
              v-else-if="item.to && !item.children && isBlocked(item.to)"
              class="flex items-center rounded-lg p-2 text-sm font-medium text-white/30 cursor-not-allowed"
              :class="isCollapsed ? 'justify-center' : 'gap-2'"
              :title="isCollapsed ? item.label : undefined"
              @click="handleBlockedClick(item.to)"
            >
              <component :is="item.icon" class="size-4 shrink-0" :stroke-width="1.5" />
              <span v-if="!isCollapsed">{{ item.label }}</span>
            </span>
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
                @click="isCollapsed ? toggleCollapse() : toggleSection(item.key)"
              >
                <component :is="item.icon" class="size-4 shrink-0" :stroke-width="1.5" />
                <span v-if="!isCollapsed" class="flex-1 text-left">{{ item.label }}</span>
                <ChevronDown
                  v-if="!isCollapsed"
                  class="size-4 shrink-0 transition-transform duration-200"
                  :class="{ 'rotate-180': isExpanded(item.key) }"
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
                <ul v-show="isExpanded(item.key) && !isCollapsed" class="overflow-hidden">
                  <li v-for="child in item.children?.filter(c => !c.hidden)" :key="child.label">
                    <!-- Blocked child link -->
                    <span
                      v-if="child.to && isBlocked(child.to)"
                      class="relative flex items-center py-2 pl-8 pr-2 text-sm text-white/30 cursor-not-allowed"
                    >
                      {{ child.label }}
                    </span>
                    <!-- Normal child link -->
                    <NuxtLink
                      v-else-if="child.to"
                      :to="child.to"
                      class="relative flex items-center py-2 pl-8 pr-2 text-sm transition-colors"
                      :class="[
                        isActive(child.to)
                          ? 'font-medium text-cnx-primary-light'
                          : 'text-white/70 hover:text-white',
                      ]"
                    >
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
                    <!-- No link child -->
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
              <li v-for="item in group" :key="'m-' + item.key">
                <NuxtLink
                  v-if="item.to && !item.children && !isBlocked(item.to)"
                  :to="item.to"
                  class="group relative flex items-center gap-2 rounded-lg p-2 text-sm font-medium text-white transition-colors hover:bg-white/5"
                  :class="{ 'text-cnx-primary-light': isActive(item.to) }"
                  @click="close"
                >
                  <component :is="item.icon" class="size-4 shrink-0" :stroke-width="1.5" />
                  <span>{{ item.label }}</span>
                </NuxtLink>
                <span
                  v-else-if="item.to && !item.children && isBlocked(item.to)"
                  class="flex items-center gap-2 rounded-lg p-2 text-sm font-medium text-white/30 cursor-not-allowed"
                  @click="handleBlockedClick(item.to)"
                >
                  <component :is="item.icon" class="size-4 shrink-0" :stroke-width="1.5" />
                  <span>{{ item.label }}</span>
                </span>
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
                    @click="toggleSection(item.key)"
                  >
                    <component :is="item.icon" class="size-4 shrink-0" :stroke-width="1.5" />
                    <span class="flex-1 text-left">{{ item.label }}</span>
                    <ChevronDown
                      class="size-4 shrink-0 transition-transform duration-200"
                      :class="{ 'rotate-180': isExpanded(item.key) }"
                      :stroke-width="1.5"
                    />
                  </button>
                  <ul v-show="isExpanded(item.key)" class="overflow-hidden">
                    <li v-for="child in item.children?.filter(c => !c.hidden)" :key="'m-' + child.label">
                      <!-- Blocked mobile child -->
                      <span
                        v-if="child.to && isBlocked(child.to)"
                        class="relative flex items-center py-2 pl-8 pr-2 text-sm text-white/30 cursor-not-allowed"
                      >
                        {{ child.label }}
                      </span>
                      <!-- Normal mobile child -->
                      <NuxtLink
                        v-else-if="child.to"
                        :to="child.to"
                        class="relative flex items-center py-2 pl-8 pr-2 text-sm transition-colors"
                        :class="[
                          isActive(child.to)
                            ? 'font-medium text-cnx-primary-light'
                            : 'text-white/70 hover:text-white',
                        ]"
                        @click="close"
                      >
                        <div
                          v-if="isActive(child.to)"
                          class="absolute inset-0 -left-3 rounded-r-lg bg-gradient-to-r from-[rgba(26,26,26,0.4)] via-[rgba(255,249,249,0.5)] to-transparent backdrop-blur-[20px]"
                        />
                        <span class="relative">{{ child.label }}</span>
                      </NuxtLink>
                      <!-- No link mobile child -->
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

  <!-- Not Verified Popup -->
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-200"
      leave-active-class="transition-opacity duration-150"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="showNotVerifiedPopup"
        class="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 px-4"
        @click.self="showNotVerifiedPopup = false"
      >
        <div class="w-full max-w-[400px] rounded-2xl border border-[#002F35] bg-gradient-to-b from-[#0a2e33] to-[#061a1e] p-6 text-center shadow-2xl">
          <div class="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-cnx-warning/10">
            <ShieldAlert class="size-7 text-cnx-warning" :stroke-width="1.5" />
          </div>
          <h3 class="text-lg font-bold text-white">{{ t('sidebar.notVerified.title') }}</h3>
          <p class="mt-2 text-sm text-white/60 leading-relaxed">{{ t('sidebar.notVerified.message') }}</p>
          <div class="mt-6 flex gap-3">
            <button
              class="flex h-10 flex-1 items-center justify-center rounded-xl border border-[#A3E5D9]/30 text-sm font-semibold text-white transition-colors hover:bg-white/5"
              @click="showNotVerifiedPopup = false"
            >
              {{ t('sidebar.notVerified.close') }}
            </button>
            <NuxtLink
              to="/profile"
              class="flex h-10 flex-1 items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110"
              @click="showNotVerifiedPopup = false; close()"
            >
              {{ t('sidebar.notVerified.goToProfile') }}
            </NuxtLink>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
