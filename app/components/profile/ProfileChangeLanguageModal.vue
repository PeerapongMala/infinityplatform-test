<script setup lang="ts">
import { X, ChevronDown, Check } from 'lucide-vue-next'
import { API_BASE } from '~/constants/api'

interface Props {
  currentLanguage?: string
}

const props = withDefaults(defineProps<Props>(), {
  currentLanguage: '',
})

const emit = defineEmits<{
  close: []
  saved: []
}>()

onMounted(() => (document.body.style.overflow = 'hidden'))
onUnmounted(() => (document.body.style.overflow = ''))

const { authFetch } = useAuthFetch()
const { allLanguages, fetchLanguages } = useLanguages()
const { t, setLocale } = useI18n()

const selected = ref(props.currentLanguage)
const submitting = ref(false)
const error = ref<string | null>(null)
const success = ref(false)

fetchLanguages()

const canSubmit = computed(
  () => selected.value !== '' && selected.value !== props.currentLanguage,
)

const handleConfirm = async () => {
  if (!canSubmit.value || submitting.value) return
  submitting.value = true
  error.value = null
  try {
    await authFetch(`${API_BASE}/profile/change-language`, {
      method: 'POST',
      body: { language: selected.value },
    })
    await setLocale(selected.value as any)
    success.value = true
  }
  catch {
    error.value = t('common.genericError')
  }
  finally {
    submitting.value = false
  }
}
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
        class="fixed inset-0 z-[100] flex justify-center overflow-y-auto bg-[rgba(29,29,31,0.4)] backdrop-blur-[2.5px]"
        :class="success ? 'items-center' : 'items-end md:items-center pb-8 md:pb-0'"
        @click="success && emit('close')"
      >
        <!-- Success Screen -->
        <div
          v-if="success"
          class="flex w-full max-w-full md:max-w-[480px] flex-col items-center gap-6 rounded-[36px] border border-white/20 bg-gradient-to-br from-[#0d2a2e] to-[#071a1e] backdrop-blur-[17px] px-9 pt-9 pb-12 mx-4 cursor-pointer select-none"
        >
          <img src="~/assets/images/icon-checkmark.png" alt="Success" class="size-[60px]" />
          <h2 class="text-2xl font-semibold text-white tracking-wide uppercase text-center">
            {{ t('profile.changeLanguage.successTitle') }}
          </h2>
          <p class="text-sm text-white text-center">
            {{ t('profile.changeLanguage.successMessage') }}
          </p>
        </div>

        <!-- Form -->
        <div
          v-else
          class="flex w-full max-w-full md:max-w-[604px] flex-col gap-6 rounded-t-2xl md:rounded-[24px] bg-gradient-to-br from-[#0d2a2e] to-[#071a1e] backdrop-blur-[17px] p-4 md:p-6 mx-0 md:mx-4"
          @click.stop
        >
          <!-- Header -->
          <div class="flex items-center justify-between">
            <span class="text-lg font-semibold uppercase text-[#A3E5D9]">
              {{ t('profile.changeLanguage.heading') }}
            </span>
            <button class="text-white transition-colors hover:text-white/70" @click="emit('close')">
              <X class="size-5" :stroke-width="1.5" />
            </button>
          </div>

          <!-- Language Dropdown -->
          <div class="flex flex-col gap-1">
            <label class="text-sm text-white">{{ t('profile.changeLanguage.languageLabel') }}</label>
            <div class="rounded-[12px] p-px bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]">
              <div class="relative bg-cnx-input-bg rounded-[11px]">
                <select
                  v-model="selected"
                  class="h-10 w-full appearance-none rounded-[11px] bg-transparent px-4 pr-10 text-sm text-white outline-none"
                >
                  <option
                    v-for="lang in allLanguages"
                    :key="lang.code"
                    :value="lang.code"
                    class="bg-cnx-dark"
                  >
                    {{ lang.name }}
                  </option>
                </select>
                <ChevronDown class="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-white/50" />
              </div>
            </div>
          </div>

          <!-- Error -->
          <div
            v-if="error"
            class="rounded-xl border border-cnx-error/30 bg-cnx-error/10 px-4 py-3 text-sm text-cnx-error"
          >
            {{ error }}
          </div>

          <!-- Footer -->
          <div class="flex flex-col-reverse md:flex-row gap-4 md:gap-6 border-t border-cnx-card-border pt-6">
            <button
              class="flex h-[48px] md:h-10 w-full md:flex-1 items-center justify-center rounded-[12px] border border-[#A3E5D9] text-sm font-semibold text-white transition-colors hover:bg-white/5"
              :disabled="submitting"
              @click="emit('close')"
            >
              {{ t('profile.changeLanguage.cancel') }}
            </button>
            <button
              class="flex h-[48px] md:h-10 w-full md:flex-1 items-center justify-center rounded-[12px] bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100"
              :disabled="!canSubmit || submitting"
              @click="handleConfirm"
            >
              {{ submitting ? t('profile.changeLanguage.saving') : t('profile.changeLanguage.confirm') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
