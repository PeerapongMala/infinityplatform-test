<script setup lang="ts">
import type { CustomAlertDefinition } from '~/types/api/custom-alert'
import { createCustomAlertApi } from '~/services/api/custom-alert'

const { isAuthenticated } = useAuth()
const { user, initProfile } = useProfile()
const { isCollapsed } = useSidebar()
const { authFetch } = useAuthFetch()

const isInitialized = ref(false)

// Custom Alerts from API
const customAlerts = ref<CustomAlertDefinition[]>([])

watch(isAuthenticated, async (authenticated) => {
  if (authenticated && !isInitialized.value) {
    isInitialized.value = true
    await initProfile().catch((e) => { console.error('[Layout] Failed to load profile:', e?.message) })
    // Fetch custom alerts
    try {
      const api = createCustomAlertApi(authFetch)
      customAlerts.value = await api.getAlerts()
    }
    catch {
      // alerts not available — non-critical
    }
  }
}, { immediate: true })

onMounted(async () => {
  if (isAuthenticated.value && !isInitialized.value) {
    isInitialized.value = true
    await initProfile().catch((e) => { console.error('[Layout] Failed to load profile:', e?.message) })
    try {
      const api = createCustomAlertApi(authFetch)
      customAlerts.value = await api.getAlerts()
    }
    catch {
      // alerts not available — non-critical
    }
  }
})

const headerUsername = computed(() => {
  const first = user.value?.firstName ?? ''
  const last = user.value?.lastName ?? ''
  return `${first} ${last}`.trim() || undefined
})

const headerUserId = computed(() => {
  const cid = user.value?.cid
  const id = user.value?.id
  const val = cid ? cid : id
  return val ? String(val) : undefined
})
</script>

<template>
  <div class="min-h-screen bg-gradient-to-b from-[#246a6e] to-black">
    <LayoutAppHeader
      :username="headerUsername"
      :user-id="headerUserId"
    />
    <LayoutAppSidebar />
    <main class="ml-0 flex flex-1 flex-col px-0 pt-[64px] pb-0 transition-all duration-300" :class="isCollapsed ? 'md:ml-[68px]' : 'md:ml-[236px]'">
      <!-- Custom Alerts from API -->
      <div
        v-for="alert in customAlerts"
        :key="alert.id"
        class="w-full bg-cnx-success/90 px-4 py-2 text-xs text-white"
        v-html="alert.content"
      />
      <slot />
    </main>
  </div>
</template>
