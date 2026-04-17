<script setup lang="ts">
import { CircleCheck } from 'lucide-vue-next'

const emit = defineEmits<{
  close: []
}>()

const { t } = useI18n()

// Lock body scroll when modal is open
onMounted(() => document.body.style.overflow = 'hidden')
onUnmounted(() => document.body.style.overflow = '')

// Auto-close after 3 seconds
onMounted(() => {
  setTimeout(() => emit('close'), 3000)
})
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        class="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(29,29,31,0.4)] backdrop-blur-[2.5px]"
        @click.self="emit('close')"
      >
        <div class="flex w-full max-w-full md:max-w-[480px] mx-4 flex-col items-center gap-6 rounded-2xl md:rounded-[36px] bg-[rgba(0,71,80,0.2)] px-6 md:px-9 pb-8 md:pb-12 pt-6 md:pt-9 backdrop-blur-[17px]">
          <!-- Checkmark Icon -->
          <CircleCheck class="size-12 text-[#A3E5D9]" :stroke-width="1.5" />

          <!-- Message -->
          <div class="flex flex-col items-center gap-6 text-center text-white">
            <h2 class="text-2xl font-semibold leading-7">
              {{ t('account.modal.editSuccess.title') }}
            </h2>
            <p class="text-sm leading-[18px]">
              {{ t('account.modal.editSuccess.message') }}
            </p>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
