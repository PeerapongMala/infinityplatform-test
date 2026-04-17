<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next'

definePageMeta({ middleware: 'auth' })

const { t } = useI18n()
const { isAuthenticated } = useAuth()
const { user, initProfile } = useProfile()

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
</script>

<template>
  <div class="min-h-[calc(100vh-64px)] w-full overflow-hidden bg-gradient-to-b from-[#161616] to-[#05191d]">
    <nav class="flex items-center gap-0.5 px-6 pt-6">
      <NuxtLink to="/" class="text-xs text-[#707A8F] hover:text-white/70 transition-colors">{{ t('profile.breadcrumb.home') }}</NuxtLink>
      <ChevronRight class="size-4 shrink-0 text-[#707A8F]" :stroke-width="1.5" />
      <NuxtLink to="/profile" class="text-xs text-[#707A8F] hover:text-white/70 transition-colors">{{ t('profile.breadcrumb.profile') }}</NuxtLink>
      <ChevronRight class="size-4 shrink-0 text-[#707A8F]" :stroke-width="1.5" />
      <span class="text-xs font-semibold text-[#606E80]">{{ t('profile.twoFactorPage.breadcrumb') }}</span>
    </nav>

    <div class="px-6 mt-6 mb-10">
      <div v-if="!user" class="flex items-center justify-center py-12">
        <div class="text-cnx-gray-light">{{ t('profile.twoFactorPage.loading') }}</div>
      </div>
      <ProfileTwoFactorAuthentication v-else />
    </div>
  </div>
</template>
