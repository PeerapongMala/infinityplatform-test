<script setup lang="ts">
import { ChevronDown, Search } from 'lucide-vue-next'
import { onClickOutside } from '@vueuse/core'
import { countries } from '~/data/countries'

const { t } = useI18n()

const props = defineProps<{
  label: string
  modelValue: string
  dialCode: string
  placeholder?: string
  error?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:dialCode': [value: string]
}>()

const open = ref(false)
const search = ref('')
const containerRef = useTemplateRef<HTMLElement>('containerRef')
const searchInputRef = ref<HTMLInputElement | null>(null)

const filtered = computed(() => {
  if (!search.value) return countries
  const q = search.value.toLowerCase()
  return countries.filter(
    c => c.label.toLowerCase().includes(q) || c.dialCode.includes(q),
  )
})

function toggle() {
  open.value = !open.value
  if (open.value) {
    search.value = ''
    nextTick(() => searchInputRef.value?.focus())
  }
}

function select(dialCode: string) {
  emit('update:dialCode', dialCode)
  open.value = false
  search.value = ''
}

function onPhoneInput(e: Event) {
  const input = e.target as HTMLInputElement
  const cleaned = input.value.replace(/\D/g, '')
  input.value = cleaned
  emit('update:modelValue', cleaned)
}

onClickOutside(containerRef, () => {
  open.value = false
  search.value = ''
})

const hasValue = computed(() => !!props.modelValue)
</script>

<template>
  <div class="flex flex-col gap-1">
    <label class="text-white text-sm leading-[18px]">{{ label }}</label>
    <div class="flex flex-col gap-0.5">
      <div
        class="rounded-[12px] p-px border-transparent transition-colors duration-200"
        :class="hasValue
          ? 'bg-[#A3E5D9]'
          : 'bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]'"
      >
        <div class="flex bg-cnx-input-bg rounded-[11px]">
          <!-- Dial code dropdown -->
          <div ref="containerRef" class="relative shrink-0">
            <button
              type="button"
              class="h-[38px] px-3 flex items-center gap-1 text-white text-sm outline-none hover:bg-white/5 rounded-l-[11px] transition-colors"
              @click="toggle"
            >
              <span class="whitespace-nowrap">{{ dialCode }}</span>
              <ChevronDown
                :size="14"
                class="text-white/70 shrink-0 transition-transform duration-200"
                :class="{ 'rotate-180': open }"
              />
            </button>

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
                class="absolute z-50 left-0 top-full mt-1 w-[280px] rounded-xl bg-cnx-input-bg border border-white/10 shadow-lg overflow-hidden"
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
                  <li v-for="country in filtered" :key="country.value">
                    <button
                      type="button"
                      class="w-full px-4 py-2 text-left text-sm transition-colors flex items-center gap-2"
                      :class="
                        dialCode === country.dialCode
                          ? 'text-cnx-teal bg-white/5'
                          : 'text-white/70 hover:text-white hover:bg-white/5'
                      "
                      @click="select(country.dialCode)"
                    >
                      <span class="shrink-0 w-[52px]">{{ country.dialCode }}</span>
                      <span class="truncate">{{ country.label }}</span>
                    </button>
                  </li>
                </ul>
              </div>
            </Transition>
          </div>

          <!-- Divider -->
          <div class="w-px bg-white/10 my-2" />

          <!-- Phone input -->
          <input
            type="tel"
            :value="modelValue"
            :placeholder="placeholder"
            class="flex-1 bg-transparent rounded-r-[11px] h-[38px] px-4 text-white text-sm placeholder:text-white/50 outline-none min-w-0"
            @input="onPhoneInput"
          />
        </div>
      </div>
      <p v-if="error" class="text-[#ff4e45] text-[10px] leading-[14px]">{{ error }}</p>
    </div>
  </div>
</template>
