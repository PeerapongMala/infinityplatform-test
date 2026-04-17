<script setup lang="ts">
import { AlertTriangle, FileQuestion } from 'lucide-vue-next'
import connextLogo from '~/assets/images/connext-logo.png'

const { t } = useI18n()

const props = defineProps<{
  error: {
    statusCode: number
    message?: string
  }
}>()

const is404 = computed(() => props.error.statusCode === 404)

const title = computed(() =>
  is404.value ? t('common.error404Title') : t('common.error500Title'),
)

const message = computed(() =>
  is404.value ? t('common.error404Message') : t('common.error500Message'),
)

function handleBack() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-cnx-page-bg-start to-cnx-page-bg-end px-4">
    <!-- Logo -->
    <img :src="connextLogo" alt="CONNEXT" class="mb-10 h-8 w-auto" />

    <!-- Icon -->
    <div class="mb-6 flex size-20 items-center justify-center rounded-full border-2 border-cnx-teal/30 bg-cnx-teal/10">
      <FileQuestion v-if="is404" class="size-10 text-cnx-teal" :stroke-width="1.5" />
      <AlertTriangle v-else class="size-10 text-cnx-warning" :stroke-width="1.5" />
    </div>

    <!-- Status Code -->
    <span class="mb-2 text-5xl font-bold text-white">{{ error.statusCode }}</span>

    <!-- Title -->
    <h1 class="mb-2 text-xl font-semibold text-white">{{ title }}</h1>

    <!-- Message -->
    <p class="mb-8 max-w-md text-center text-sm text-white/60">{{ message }}</p>

    <!-- Back Button -->
    <button
      class="flex h-12 items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end px-8 text-sm font-semibold text-white transition-all hover:brightness-110"
      @click="handleBack"
    >
      {{ t('common.backToHome') }}
    </button>
  </div>
</template>
