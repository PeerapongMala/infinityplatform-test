<script setup lang="ts">
const { isAuthenticated } = useAuth()
const { user, initProfile } = useProfile()
const { isCollapsed } = useSidebar()

const isInitialized = ref(false)

watch(isAuthenticated, async (authenticated) => {
  if (authenticated && !isInitialized.value) {
    isInitialized.value = true
    await initProfile().catch(() => {})
  }
}, { immediate: true })

onMounted(async () => {
  if (isAuthenticated.value && !isInitialized.value) {
    isInitialized.value = true
    await initProfile().catch(() => {})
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
      <slot />
    </main>
  </div>
</template>
