<script setup lang="ts">
import { ChevronDown } from 'lucide-vue-next'
import { cn } from '~/lib/utils'

const props = defineProps<{
  modelValue?: string | number
  disabled?: boolean
  placeholder?: string
  class?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <div class="bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)] rounded-[12px] p-px">
    <div class="relative bg-cnx-input-bg rounded-[11px]">
      <select
        :value="modelValue"
        :disabled="disabled"
        :class="cn(
          'h-10 w-full appearance-none rounded-[11px] bg-transparent px-4 pr-10 text-sm text-white outline-none transition-colors',
          !modelValue && 'text-white/50',
          disabled && 'opacity-50 cursor-not-allowed',
          props.class,
        )"
        @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
      >
        <option v-if="placeholder" value="" disabled>{{ placeholder }}</option>
        <slot />
      </select>
      <ChevronDown
        class="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-white/50"
      />
    </div>
  </div>
</template>
