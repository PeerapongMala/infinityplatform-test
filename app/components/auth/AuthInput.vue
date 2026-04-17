<script setup lang="ts">
import { Eye, EyeOff } from 'lucide-vue-next'

const props = defineProps<{
  label: string
  modelValue: string
  type?: string
  placeholder?: string
  optional?: boolean
  error?: string
  disabled?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const { t } = useI18n()
const showPassword = ref(false)

const inputType = computed(() => {
  if (props.type === 'password') {
    return showPassword.value ? 'text' : 'password'
  }
  return props.type || 'text'
})
</script>

<template>
  <div class="flex flex-col gap-1">
    <label class="text-white text-sm leading-[18px]">
      {{ label }}
      <span v-if="optional" class="text-[#c7c7c7] text-[10px] italic ml-1">{{ t('common.optional') }}</span>
    </label>
    <div class="flex flex-col gap-0.5">
      <GradientInput
        :model-value="modelValue"
        :type="inputType"
        :placeholder="placeholder"
        :disabled="disabled"
        highlight-when-filled
        :class="type === 'password' ? 'h-[38px] pr-10' : 'h-[38px]'"
        @update:model-value="emit('update:modelValue', $event)"
      >
        <template v-if="type === 'password'" #suffix>
          <button
            type="button"
            class="text-white hover:text-white/50 transition-colors"
            @click="showPassword = !showPassword"
          >
            <Eye v-if="showPassword" :size="16" />
            <EyeOff v-else :size="16" />
          </button>
        </template>
      </GradientInput>
      <p v-if="error" class="text-[#ff4e45] text-[10px] leading-[14px]">{{ error }}</p>
    </div>
  </div>
</template>
