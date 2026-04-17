<script setup lang="ts">
defineOptions({ inheritAttrs: false })

import { cn } from '~/lib/utils'

const props = withDefaults(defineProps<{
  modelValue?: string | number
  type?: string
  placeholder?: string
  disabled?: boolean
  readonly?: boolean
  min?: string | number
  max?: string | number
  step?: string | number
  maxlength?: string | number
  inputmode?: string
  autocomplete?: string
  highlightWhenFilled?: boolean
  class?: string
}>(), {
  type: 'text',
})

const isFilled = computed(() => props.modelValue !== undefined && props.modelValue !== '')

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const attrs = useAttrs()
</script>

<template>
  <div
    class="rounded-[12px] p-px transition-colors duration-200"
    :class="highlightWhenFilled && isFilled
      ? 'bg-[#A3E5D9]'
      : 'bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]'"
  >
    <div class="relative bg-cnx-input-bg rounded-[11px]">
      <input
        :type="type"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        :min="min"
        :max="max"
        :step="step"
        :maxlength="maxlength"
        :inputmode="(inputmode as any)"
        :autocomplete="autocomplete"
        :class="cn(
          'h-10 w-full rounded-[11px] bg-transparent px-4 text-sm text-white placeholder:text-white/50 outline-none transition-colors',
          disabled && 'opacity-50 cursor-not-allowed',
          readonly && 'text-white/70',
          $slots.suffix && 'pr-14',
          props.class,
        )"
        v-bind="attrs"
        @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      />
      <span v-if="$slots.suffix" class="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-white">
        <slot name="suffix" />
      </span>
    </div>
  </div>
</template>
