<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next'

definePageMeta({ middleware: 'auth' })
const { t } = useI18n()
</script>

<template>
  <div class="w-full overflow-hidden bg-gradient-to-b from-[#161616] to-[#05191d]">
    <nav class="flex items-center gap-0.5 px-6 pt-6">
      <NuxtLink to="/" class="text-xs text-[#707A8F] hover:text-white/70 transition-colors">{{ t('profile.breadcrumb.home') }}</NuxtLink>
      <ChevronRight class="size-4 shrink-0 text-[#707A8F]" :stroke-width="1.5" />
      <NuxtLink to="/profile" class="text-xs text-[#707A8F] hover:text-white/70 transition-colors">{{ t('profile.breadcrumb.profile') }}</NuxtLink>
      <ChevronRight class="size-4 shrink-0 text-[#707A8F]" :stroke-width="1.5" />
      <span class="text-xs font-semibold text-[#606E80]">{{ t('profile.myAgreement.breadcrumb') }}</span>
    </nav>

    <div class="px-6 mt-6 mb-10">
      <ProfileMyAgreement />
    </div>
  </div>
</template>
