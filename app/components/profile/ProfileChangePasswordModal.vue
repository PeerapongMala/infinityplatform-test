<script setup lang="ts">
import { X, Eye, EyeOff, Check } from 'lucide-vue-next'
import type { ChangePasswordRequest } from '~/types/api/profile'
import { API_BASE } from '~/constants/api'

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
  { label: 'At least 8 characters long', valid: form.newPassword.length >= 8 },
  { label: 'At least 1 lowercase letter', valid: /[a-z]/.test(form.newPassword) },
  { label: 'At least 1 uppercase letter', valid: /[A-Z]/.test(form.newPassword) },
  { label: 'At least 1 digit', valid: /\d/.test(form.newPassword) },
  { label: 'At least 1 special character', valid: /[^a-zA-Z0-9]/.test(form.newPassword) },
])

const allRulesPass = computed(() => passwordRules.value.every(r => r.valid))

const canSubmit = computed(() =>
  form.currentPassword !== ''
  && form.newPassword !== ''
  && form.confirmPassword !== ''
  && allRulesPass.value,
)

const handleSave = async () => {
  if (!canSubmit.value || submitting.value) return

  if (form.newPassword !== form.confirmPassword) {
    error.value = 'New password and confirm password do not match'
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
  catch (e: any) {
    const data = e?.data
    if (data?.errors) {
      if (Array.isArray(data.errors)) {
        error.value = data.errors[0] || data.message || 'Failed to change password'
      }
      else if (data.errors?.children) {
        const children = data.errors.children
        for (const field in children) {
          if (children[field]?.errors?.[0]) {
            error.value = children[field].errors[0]
            break
          }
        }
        if (!error.value) error.value = data.message || 'Failed to change password'
      }
      else {
        error.value = data.message || 'Failed to change password'
      }
    }
    else {
      error.value = data?.message || e?.message || 'Failed to change password'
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
            PASSWORD CHANGED
          </h2>
          <p class="text-sm text-cnx-gray-light text-center">
            Your new password has been changed
          </p>
        </div>

        <!-- Form -->
        <div v-else class="flex w-full max-w-full md:max-w-[560px] flex-col gap-6 rounded-t-2xl md:rounded-2xl bg-gradient-to-br from-[#0d2a2e] to-[#071a1e] p-4 md:p-6 mx-0 md:mx-4">
          <!-- Header -->
          <div class="flex items-center justify-between">
            <span class="text-base font-semibold uppercase text-white">
              CHANGE PASSWORD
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
              <label class="text-sm text-white">Current Password</label>
              <div class="rounded-[12px] p-px bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]">
                <div class="relative bg-[#092a30] rounded-[11px]">
                  <input
                    v-model="form.currentPassword"
                    :type="showCurrent ? 'text' : 'password'"
                    placeholder="Enter your password"
                    autocomplete="current-password"
                    class="h-10 w-full rounded-[11px] bg-transparent px-4 pr-10 text-sm text-white placeholder:text-white/50 outline-none"
                  />
                  <button
                    type="button"
                    class="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/80 transition-colors"
                    @click="showCurrent = !showCurrent"
                  >
                    <Eye v-if="!showCurrent" class="size-4" :stroke-width="1.5" />
                    <EyeOff v-else class="size-4" :stroke-width="1.5" />
                  </button>
                </div>
              </div>
            </div>

            <!-- New Password + Confirm Password (side by side) -->
            <div class="flex flex-col gap-3">
              <div class="flex gap-4">
                <div class="flex flex-1 flex-col gap-1">
                  <label class="text-sm text-white">New Password</label>
                  <div class="rounded-[12px] p-px bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]">
                    <div class="relative bg-[#092a30] rounded-[11px]">
                      <input
                        v-model="form.newPassword"
                        :type="showNew ? 'text' : 'password'"
                        placeholder="Enter your password"
                        autocomplete="new-password"
                        class="h-10 w-full rounded-[11px] bg-transparent px-4 pr-10 text-sm text-white placeholder:text-white/50 outline-none"
                      />
                      <button
                        type="button"
                        class="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/80 transition-colors"
                        @click="showNew = !showNew"
                      >
                        <Eye v-if="!showNew" class="size-4" :stroke-width="1.5" />
                        <EyeOff v-else class="size-4" :stroke-width="1.5" />
                      </button>
                    </div>
                  </div>
                </div>

                <div class="flex flex-1 flex-col gap-1">
                  <label class="text-sm text-white">Confirm Password</label>
                  <div class="rounded-[12px] p-px bg-[linear-gradient(to_right,rgba(0,47,53,1)_0%,rgba(163,229,217,0.2)_50%,rgba(0,47,53,1)_100%)]">
                    <div class="relative bg-[#092a30] rounded-[11px]">
                      <input
                        v-model="form.confirmPassword"
                        :type="showConfirm ? 'text' : 'password'"
                        placeholder="Confirm your password"
                        autocomplete="new-password"
                        class="h-10 w-full rounded-[11px] bg-transparent px-4 pr-10 text-sm text-white placeholder:text-white/50 outline-none"
                      />
                      <button
                        type="button"
                        class="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/80 transition-colors"
                        @click="showConfirm = !showConfirm"
                      >
                        <Eye v-if="!showConfirm" class="size-4" :stroke-width="1.5" />
                        <EyeOff v-else class="size-4" :stroke-width="1.5" />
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
                </div>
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
              @click="handleSave"
            >
              {{ submitting ? 'Saving...' : 'Confirm' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
