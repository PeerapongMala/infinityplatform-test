<script setup lang="ts">
import { X, Eye, EyeOff } from 'lucide-vue-next'
import type { AccountDefinition, ChangeAccountPasswordRequest } from '~/types/api/account'
import type { ResultDefinition } from '~/types/api/shared'
import { API_BASE } from '~/constants/api'
import accountAvatarImg from '~/assets/images/account-avatar.png'

interface Props {
  account: AccountDefinition
  iconUrl?: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
  close: []
  saved: []
}>()

// Lock body scroll when modal is open
onMounted(() => document.body.style.overflow = 'hidden')
onUnmounted(() => document.body.style.overflow = '')

// Form state
const form = reactive({
  password: '',
  passwordType: 'main' as 'investor' | 'main',
})

const { authFetch } = useAuthFetch()
const showPassword = ref(false)
const submitting = ref(false)
const error = ref<string | null>(null)

const handleSave = async () => {
  if (!form.password || submitting.value) return

  submitting.value = true
  error.value = null

  try {
    const res = await authFetch<ResultDefinition>(`${API_BASE}/accounts/change/password`, {
      method: 'POST',
      body: {
        loginSid: props.account.loginSid,
        password: form.password,
        passwordType: form.passwordType,
      } as ChangeAccountPasswordRequest,
    })
    if (res.result === false) {
      error.value = res.message || 'Failed to change password'
      return
    }
    emit('saved')
  }
  catch (e: any) {
    const data = e?.data
    // Parse FXBO Symfony error format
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
        if (!error.value) {
          error.value = data.message || 'Failed to change password'
        }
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
        @click.self="emit('close')"
      >
        <div class="flex w-full max-w-full md:max-w-[604px] mx-3 md:mx-4 flex-col gap-6 rounded-2xl md:rounded-3xl bg-[rgba(0,71,80,0.2)] p-4 md:p-6 backdrop-blur-[17px]">
          <!-- Header -->
          <div class="flex items-center gap-6">
            <span class="flex-1 text-lg font-semibold uppercase text-[#A3E5D9]">
              CHANGE PASSWORD
            </span>
            <button
              class="text-white transition-colors hover:text-white/70"
              @click="emit('close')"
            >
              <X class="size-5" :stroke-width="1.5" />
            </button>
          </div>

          <!-- Account Info -->
          <div class="flex items-center gap-4">
            <div class="size-[62px] shrink-0 overflow-hidden rounded-xl">
              <img
                :src="iconUrl || accountAvatarImg"
                alt="Account"
                class="size-full object-cover"
              />
            </div>
            <div class="flex flex-col gap-1">
              <div class="flex items-center gap-0.5">
                <span class="w-[100px] text-sm font-normal text-[#9FA6B4]">Account ID</span>
                <span class="text-sm font-medium text-[#A3E5D9]">{{ account.login || account.loginSid }}</span>
              </div>
              <div class="flex items-center gap-0.5">
                <span class="w-[100px] text-sm font-normal text-[#9FA6B4]">Account type</span>
                <span class="text-sm font-medium text-[#A3E5D9]">{{ account.type?.title || '-' }}</span>
              </div>
            </div>
          </div>

          <!-- Form -->
          <div class="flex flex-col gap-4">
            <!-- Password Type -->
            <div class="flex flex-col gap-1">
              <label class="text-sm text-white">Password Type</label>
              <div class="flex gap-4">
                <button
                  class="flex h-10 flex-1 items-center justify-center rounded-xl border text-sm font-medium transition-colors"
                  :class="form.passwordType === 'main' ? 'border-cnx-primary-light bg-cnx-primary-light/10 text-cnx-primary-light' : 'border-[#002F35] text-white hover:border-white/30'"
                  @click="form.passwordType = 'main'"
                >
                  Main Password
                </button>
                <button
                  class="flex h-10 flex-1 items-center justify-center rounded-xl border text-sm font-medium transition-colors"
                  :class="form.passwordType === 'investor' ? 'border-cnx-primary-light bg-cnx-primary-light/10 text-cnx-primary-light' : 'border-[#002F35] text-white hover:border-white/30'"
                  @click="form.passwordType = 'investor'"
                >
                  Investor Password
                </button>
              </div>
            </div>

            <!-- New Password -->
            <div class="flex flex-col gap-1">
              <label class="text-sm text-white">New Password</label>
              <GradientInput
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="Enter new password"
              >
                <template #suffix>
                  <button
                    class="text-white/50 hover:text-white"
                    @click="showPassword = !showPassword"
                  >
                    <Eye v-if="!showPassword" class="size-4" />
                    <EyeOff v-else class="size-4" />
                  </button>
                </template>
              </GradientInput>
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
          <div class="flex gap-4 border-t border-[#002F35] pt-6">
            <button
              class="flex h-10 flex-1 items-center justify-center rounded-xl border border-[#A3E5D9] text-sm font-semibold text-white transition-colors hover:bg-white/5"
              :disabled="submitting"
              @click="emit('close')"
            >
              Cancel
            </button>
            <button
              class="flex h-10 flex-1 items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100"
              :disabled="!form.password || submitting"
              @click="handleSave"
            >
              {{ submitting ? 'Saving...' : 'Change Password' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
