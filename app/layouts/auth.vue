<script setup lang="ts">
import authBg from '~/assets/images/auth-bg.jpg'
</script>

<template>
  <div
    class="min-h-screen bg-cover bg-center bg-no-repeat"
    :style="{ backgroundImage: `url(${authBg})` }"
  >
    <div class="flex min-h-screen items-center justify-center">
      <slot />
    </div>
  </div>
</template>
