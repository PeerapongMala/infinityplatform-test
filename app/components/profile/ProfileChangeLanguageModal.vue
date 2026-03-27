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
const { setLocale } = useI18n()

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
  catch (e: any) {
    const data = e?.data
    if (data?.errors) {
      if (Array.isArray(data.errors)) {
        error.value = data.errors[0] || data.message || 'Failed to update language'
      }
      else if (data.errors?.children) {
        const children = data.errors.children
        for (const field in children) {
          if (children[field]?.errors?.[0]) {
            error.value = children[field].errors[0]
            break
          }
        }
        if (!error.value) error.value = data.message || 'Failed to update language'
      }
      else {
        error.value = data.message || 'Failed to update language'
      }
    }
    else {
      error.value = data?.message || e?.message || 'Failed to update language'
    }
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
        class="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(29,29,31,0.4)] backdrop-blur-[2.5px]"
        @click="success && emit('close')"
      >
        <!-- Success Screen -->
        <div
          v-if="success"
          class="flex w-full max-w-full md:max-w-[480px] flex-col items-center gap-4 rounded-t-2xl md:rounded-2xl bg-gradient-to-br from-[#0d2a2e] to-[#071a1e] px-6 py-8 md:px-10 md:py-10 mx-0 md:mx-4 cursor-pointer select-none"
        >
          <div class="flex size-14 items-center justify-center rounded-full border-2 border-cnx-teal">
            <Check class="size-7 text-cnx-teal" :stroke-width="2.5" />
          </div>
          <h2 class="text-xl font-bold text-white tracking-wide uppercase text-center">
            LANGUAGE CHANGED
          </h2>
          <p class="text-sm text-cnx-gray-light text-center">
            Your communication language has been changed
          </p>
        </div>

        <!-- Form -->
        <div
          v-else
          class="flex w-full max-w-full md:max-w-[560px] flex-col gap-6 rounded-t-2xl md:rounded-2xl bg-gradient-to-br from-[#0d2a2e] to-[#071a1e] p-4 md:p-6 mx-0 md:mx-4"
          @click.stop
        >
          <!-- Header -->
          <div class="flex items-center justify-between">
            <span class="text-base font-semibold uppercase text-white">
              CHANGE COMMUNICATION LANGUAGE
            </span>
            <button class="text-white transition-colors hover:text-white/70" @click="emit('close')">
              <X class="size-5" :stroke-width="1.5" />
            </button>
          </div>

          <!-- Language Dropdown -->
          <div class="flex flex-col gap-1">
            <label class="text-sm text-white">Communication Language</label>
            <div class="rounded-[12px] p-px bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]">
              <div class="relative bg-[#092a30] rounded-[11px]">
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
          <div class="flex gap-4">
            <button
              class="flex h-11 flex-1 items-center justify-center rounded-full border border-white/30 text-sm font-semibold text-white transition-colors hover:bg-white/5"
              :disabled="submitting"
              @click="emit('close')"
            >
              Cancel
            </button>
            <button
              class="flex h-11 flex-1 items-center justify-center rounded-full bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100"
              :disabled="!canSubmit || submitting"
              @click="handleConfirm"
            >
              {{ submitting ? 'Saving...' : 'Confirm' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
