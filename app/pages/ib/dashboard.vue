<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const config = useRuntimeConfig()
const { iframeUrl } = useEncryptedIframeUrl(config.public.ibDashboardBaseUrl as string || '')
</script>

<template>
  <div class="w-full min-h-[calc(100vh-64px)] bg-gradient-to-b from-[#161616] to-[#05191d]">
    <iframe
      v-if="iframeUrl"
      :src="iframeUrl"
      class="w-full h-[calc(100vh-64px)] border-none"
      allow="fullscreen"
    />
    <div v-else class="flex items-center justify-center h-[calc(100vh-64px)]">
      <p class="text-cnx-gray-light">IB Dashboard URL is not configured</p>
    </div>
  </div>
</template>
