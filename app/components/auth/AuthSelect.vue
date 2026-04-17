<script setup lang="ts">
import { ChevronDown, Search } from 'lucide-vue-next'
import { onClickOutside } from '@vueuse/core'

const { t } = useI18n()

const props = defineProps<{
  label: string
  modelValue: string
  options: { label: string; value: string }[]
  placeholder?: string
  error?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const open = ref(false)
const search = ref('')
const containerRef = useTemplateRef<HTMLElement>('containerRef')
const searchInputRef = ref<HTMLInputElement | null>(null)

const selectedLabel = computed(() =>
  props.options.find(o => o.value === props.modelValue)?.label ?? '',
)

const filtered = computed(() => {
  if (!search.value) return props.options
  const q = search.value.toLowerCase()
  return props.options.filter(o => o.label.toLowerCase().includes(q))
})

function toggle() {
  open.value = !open.value
  if (open.value) {
    search.value = ''
    nextTick(() => searchInputRef.value?.focus())
  }
}

function select(value: string) {
  emit('update:modelValue', value)
  open.value = false
  search.value = ''
}

onClickOutside(containerRef, () => {
  open.value = false
  search.value = ''
})
</script>

<template>
  <div class="flex flex-col gap-1">
    <label class="text-white text-sm leading-[18px]">{{ label }}</label>
    <div class="flex flex-col gap-0.5">
      <div ref="containerRef" class="relative">
        <!-- Trigger -->
        <div
            class="rounded-[12px] p-px border-transparent transition-colors duration-200"
            :class="modelValue
              ? 'bg-[#A3E5D9]'
              : 'bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]'"
          >
          <button
            type="button"
            class="w-full bg-cnx-input-bg rounded-[11px] h-[38px] px-4 text-sm text-left flex items-center justify-between outline-none"
            :class="modelValue ? 'text-white' : 'text-white/50'"
            @click="toggle"
          >
            <span class="truncate">{{ selectedLabel || placeholder }}</span>
            <ChevronDown
              :size="16"
              class="text-white shrink-0 transition-transform duration-200"
              :class="{ 'rotate-180': open }"
            />
          </button>
        </div>

        <!-- Dropdown -->
        <Transition
          enter-active-class="transition duration-150 ease-out"
          enter-from-class="opacity-0 -translate-y-1"
          enter-to-class="opacity-100 translate-y-0"
          leave-active-class="transition duration-100 ease-in"
          leave-from-class="opacity-100 translate-y-0"
          leave-to-class="opacity-0 -translate-y-1"
        >
          <div
            v-show="open"
            class="absolute z-50 left-0 right-0 top-full mt-1 rounded-xl bg-cnx-input-bg border border-white/10 shadow-lg overflow-hidden"
          >
            <!-- Search input -->
            <div class="p-2 border-b border-white/10">
              <div class="flex items-center gap-2 px-3 h-[34px] rounded-lg bg-white/5">
                <Search :size="14" class="text-white/40 shrink-0" />
                <input
                  ref="searchInputRef"
                  v-model="search"
                  type="text"
                  :placeholder="t('common.search')"
                  class="w-full bg-transparent text-sm text-white placeholder-white/40 outline-none"
                />
              </div>
            </div>

            <!-- Options list -->
            <ul class="max-h-[200px] overflow-y-auto py-1 scrollbar-hide">
              <li v-if="filtered.length === 0" class="px-4 py-2 text-sm text-white/40">
                {{ t('common.noResultsFound') }}
              </li>
              <li v-for="option in filtered" :key="option.value">
                <button
                  type="button"
                  class="w-full px-4 py-2 text-left text-sm transition-colors"
                  :class="
                    modelValue === option.value
                      ? 'text-cnx-teal bg-white/5'
                      : 'text-white/70 hover:text-white hover:bg-white/5'
                  "
                  @click="select(option.value)"
                >
                  {{ option.label }}
                </button>
              </li>
            </ul>
          </div>
        </Transition>
      </div>
      <p v-if="error" class="text-[#ff4e45] text-[10px] leading-[14px]">{{ error }}</p>
    </div>
  </div>
</template>
