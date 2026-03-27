<script setup lang="ts">
import { Languages, ChevronDown } from 'lucide-vue-next'

const emit = defineEmits<{
  change: [localeCode: string]
}>()

const { locale, setLocale } = useI18n()
const { availableLanguages, fetchLanguages, toLocaleCode, currentLocaleLabel } = useLanguages()

const showLangDropdown = ref(false)

onMounted(() => fetchLanguages())

function selectLanguage(code: string) {
  const localeCode = toLocaleCode(code)
  setLocale(localeCode as typeof locale.value)
  showLangDropdown.value = false
  emit('change', localeCode)
}

function onClickOutside() {
  showLangDropdown.value = false
}
</script>

<template>
  <div class="relative z-50">
    <button
      type="button"
      class="flex items-center gap-2 transition-colors hover:opacity-80"
      @click="showLangDropdown = !showLangDropdown"
    >
      <Languages class="size-4 text-white" />
      <span class="text-sm text-white">{{ currentLocaleLabel }}</span>
      <ChevronDown
        class="size-4 text-white transition-transform"
        :class="showLangDropdown ? 'rotate-180' : ''"
      />
    </button>

    <!-- Dropdown -->
    <Transition name="fade">
      <div
        v-if="showLangDropdown"
        class="absolute right-0 top-full z-50 mt-2 min-w-[160px] rounded-xl border border-cnx-primary-light/20 bg-[#0a2e33]/95 py-2 shadow-[0_8px_32px_rgba(0,0,0,0.5)] backdrop-blur-xl"
      >
        <button
          v-for="loc in availableLanguages"
          :key="loc.code"
          type="button"
          class="flex w-full items-center px-4 py-2 text-sm transition-colors"
          :class="locale === loc.code ? 'text-cnx-primary-light' : 'text-white hover:text-cnx-primary-light'"
          @click="selectLanguage(loc.code)"
        >
          {{ loc.name }}
        </button>
      </div>
    </Transition>

    <!-- Click outside overlay -->
    <div
      v-if="showLangDropdown"
      class="fixed inset-0 z-[-1]"
      @click="onClickOutside"
    />
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
