<script setup lang="ts">
interface Props {
  title: string
}

defineProps<Props>()
</script>

<template>
  <div class="rounded-t-xl bg-[#288d81] px-6 py-4">
    <h2 class="text-2xl font-semibold text-cnx-white tracking-[0.2em] uppercase">
      {{ title }}
    </h2>
  </div>
</template>
