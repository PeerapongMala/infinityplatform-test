<script setup lang="ts">
const { t } = useI18n()
const { isAuthenticated } = useAuth()

if (isAuthenticated.value) {
  navigateTo('/dashboard')
} else {
  navigateTo('/login')
}
</script>

<template>
  <div class="flex items-center justify-center min-h-[50vh]">
    <p class="text-cnx-gray-light">{{ t('common.redirecting') }}</p>
  </div>
</template>
