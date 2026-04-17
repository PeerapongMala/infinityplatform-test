<script setup lang="ts">
import { X, Eye, EyeOff, Check, Info } from 'lucide-vue-next'
import type { ChangePasswordRequest } from '~/types/api/profile'
import { API_BASE } from '~/constants/api'

const { t } = useI18n()

const emit = defineEmits<{
  close: []
  saved: []
}>()

onMounted(() => document.body.style.overflow = 'hidden')
onUnmounted(() => document.body.style.overflow = '')

const { authFetch } = useAuthFetch()

const form = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const showCurrent = ref(false)
const showNew = ref(false)
const showConfirm = ref(false)

const submitting = ref(false)
const error = ref<string | null>(null)
const success = ref(false)

const passwordRules = computed(() => [
  { label: t('profile.changePassword.ruleMinLength'), valid: form.newPassword.length >= 8 },
  { label: t('profile.changePassword.ruleLowercase'), valid: /[a-z]/.test(form.newPassword) },
  { label: t('profile.changePassword.ruleUppercase'), valid: /[A-Z]/.test(form.newPassword) },
  { label: t('profile.changePassword.ruleDigit'), valid: /\d/.test(form.newPassword) },
  { label: t('profile.changePassword.ruleSpecial'), valid: /[^a-zA-Z0-9]/.test(form.newPassword), hasTooltip: true },
])

const allRulesPass = computed(() => passwordRules.value.every(r => r.valid))

const passwordsMatch = computed(() =>
  form.confirmPassword === '' || form.newPassword === form.confirmPassword,
)

const canSubmit = computed(() =>
  form.currentPassword !== ''
  && form.newPassword !== ''
  && form.confirmPassword !== ''
  && allRulesPass.value
  && form.newPassword === form.confirmPassword,
)

const handleSave = async () => {
  if (!canSubmit.value || submitting.value) return

  if (form.newPassword !== form.confirmPassword) {
    error.value = t('profile.changePassword.mismatchError')
    return
  }

  submitting.value = true
  error.value = null

  try {
    await authFetch(`${API_BASE}/profile/change-password`, {
      method: 'POST',
      body: {
        oldPassword: form.currentPassword,
        newPassword: form.newPassword,
      } as ChangePasswordRequest,
    })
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
            {{ t('profile.changePassword.successTitle') }}
          </h2>
          <p class="text-sm text-white text-center">
            {{ t('profile.changePassword.successMessage') }}
          </p>
        </div>

        <!-- Form -->
        <div v-else class="flex w-full max-w-full md:max-w-[604px] flex-col gap-6 rounded-t-2xl md:rounded-[24px] bg-gradient-to-br from-[#0d2a2e] to-[#071a1e] backdrop-blur-[17px] p-4 md:p-6 mx-0 md:mx-4">
          <!-- Header -->
          <div class="flex items-center justify-between">
            <span class="text-lg font-semibold uppercase text-[#A3E5D9]">
              {{ t('profile.changePassword.heading') }}
            </span>
            <button
              class="text-white transition-colors hover:text-white/70"
              @click="emit('close')"
            >
              <X class="size-5" :stroke-width="1.5" />
            </button>
          </div>

          <!-- Form -->
          <div class="flex flex-col gap-4">
            <!-- Current Password (full width) -->
            <div class="flex flex-col gap-1">
              <label class="text-sm text-white">{{ t('profile.changePassword.currentPasswordLabel') }}</label>
              <div class="rounded-[12px] p-px bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]">
                <div class="relative bg-cnx-input-bg rounded-[11px]">
                  <input
                    v-model="form.currentPassword"
                    :type="showCurrent ? 'text' : 'password'"
                    :placeholder="t('profile.changePassword.currentPasswordPlaceholder')"
                    autocomplete="off"
                    class="h-10 w-full rounded-[11px] bg-transparent px-4 pr-10 text-sm text-white placeholder:text-white/50 outline-none"
                  />
                  <button
                    type="button"
                    class="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/80 transition-colors"
                    @click="showCurrent = !showCurrent"
                  >
                    <EyeOff v-if="!showCurrent" class="size-4" :stroke-width="1.5" />
                    <Eye v-else class="size-4" :stroke-width="1.5" />
                  </button>
                </div>
              </div>
            </div>

            <!-- New Password + Confirm Password (stacked on mobile, side by side on desktop) -->
            <div class="flex flex-col gap-3">
              <div class="flex flex-col md:flex-row gap-4">
                <div class="flex flex-1 flex-col gap-1">
                  <label class="text-sm text-white">{{ t('profile.changePassword.newPasswordLabel') }}</label>
                  <div class="rounded-[12px] p-px bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]">
                    <div class="relative bg-cnx-input-bg rounded-[11px]">
                      <input
                        v-model="form.newPassword"
                        :type="showNew ? 'text' : 'password'"
                        :placeholder="t('profile.changePassword.newPasswordPlaceholder')"
                        autocomplete="off"
                        class="h-10 w-full rounded-[11px] bg-transparent px-4 pr-10 text-sm text-white placeholder:text-white/50 outline-none"
                      />
                      <button
                        type="button"
                        class="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/80 transition-colors"
                        @click="showNew = !showNew"
                      >
                        <EyeOff v-if="!showNew" class="size-4" :stroke-width="1.5" />
                        <Eye v-else class="size-4" :stroke-width="1.5" />
                      </button>
                    </div>
                  </div>
                </div>

                <div class="flex flex-1 flex-col gap-1">
                  <label class="text-sm text-white">{{ t('profile.changePassword.confirmPasswordLabel') }}</label>
                  <div class="rounded-[12px] p-px bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]">
                    <div class="relative bg-cnx-input-bg rounded-[11px]">
                      <input
                        v-model="form.confirmPassword"
                        :type="showConfirm ? 'text' : 'password'"
                        :placeholder="t('profile.changePassword.confirmPasswordPlaceholder')"
                        autocomplete="off"
                        class="h-10 w-full rounded-[11px] bg-transparent px-4 pr-10 text-sm text-white placeholder:text-white/50 outline-none"
                      />
                      <button
                        type="button"
                        class="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/80 transition-colors"
                        @click="showConfirm = !showConfirm"
                      >
                        <EyeOff v-if="!showConfirm" class="size-4" :stroke-width="1.5" />
                        <Eye v-else class="size-4" :stroke-width="1.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Password Rules (shown when typing new password) -->
              <div v-if="form.newPassword" class="flex flex-col gap-1.5">
                <div
                  v-for="rule in passwordRules"
                  :key="rule.label"
                  class="flex items-center gap-2 text-xs transition-colors"
                  :class="rule.valid ? 'text-cnx-success' : 'text-cnx-error'"
                >
                  <Check v-if="rule.valid" class="size-3 shrink-0" :stroke-width="2.5" />
                  <X v-else class="size-3 shrink-0" :stroke-width="2.5" />
                  {{ rule.label }}
                  <!-- Tooltip for special character info -->
                  <span v-if="rule.hasTooltip" class="group relative">
                    <Info class="size-3 shrink-0 cursor-help text-white/50" :stroke-width="2" />
                    <span class="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#1a1a1a] px-3 py-1.5 text-xs text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                      {{ t('profile.changePassword.specialCharExample') }}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Password mismatch warning -->
          <div
            v-if="form.confirmPassword && !passwordsMatch"
            class="flex items-center gap-2 text-xs text-cnx-error"
          >
            <X class="size-3 shrink-0" :stroke-width="2.5" />
            {{ t('profile.changePassword.mismatchError') }}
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
              {{ t('profile.changePassword.cancel') }}
            </button>
            <button
              class="flex h-[48px] md:h-10 w-full md:flex-1 items-center justify-center rounded-[12px] bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100"
              :disabled="!canSubmit || submitting"
              @click="handleSave"
            >
              {{ submitting ? t('profile.changePassword.saving') : t('profile.changePassword.confirm') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
