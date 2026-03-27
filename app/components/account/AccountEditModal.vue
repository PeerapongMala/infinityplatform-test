<script setup lang="ts">
import { X } from 'lucide-vue-next'
import type { AccountDefinition, ChangeLeverageRequest } from '~/types/api/account'
import type { ResultDefinition } from '~/types/api/shared'
import { API_BASE } from '~/constants/api'
import accountAvatarImg from '~/assets/images/account-avatar.png'

interface Props {
  account: AccountDefinition
  iconUrl?: string
  isDemo?: boolean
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
const apiName = props.account.customFields?.find(f => f.name === 'name')?.value || ''
const localName = import.meta.client && props.account.login
  ? (localStorage.getItem(`account:name:${props.account.login}`) || '')
  : ''
const originalName = apiName || localName
const form = reactive({
  name: originalName,
  leverage: String(props.account.leverage || ''),
})

const originalLeverage = String(props.account.leverage || '')
const { authFetch } = useAuthFetch()

const submitting = ref(false)
const error = ref<string | null>(null)

// Leverage options: use type.leverages if available, otherwise fallback
const leverageOptions = computed(() => {
  const type = props.account.type
  if (type?.leverages && type.leverages.length > 0) {
    return type.leverages
  }
  const max = type?.maxLeverage || 2000
  const defaults = [1, 10, 25, 50, 100, 200, 300, 400, 500, 1000, 2000]
  return defaults.filter(l => l <= max)
})

const hasChanges = computed(() => {
  return form.leverage !== originalLeverage || form.name !== originalName
})

const handleSave = async () => {
  if (!hasChanges.value || submitting.value) return

  submitting.value = true
  error.value = null

  try {
    // Save account name
    if (form.name !== originalName && props.account.login) {
      const storageKey = `account:name:${props.account.login}`

      // MT5 API update name (both Live & Demo)
      const res = await $fetch<{ success: boolean; data: { name: string } }>('/api/mt5/account/update-name', {
        method: 'POST',
        body: props.isDemo
          ? { login: Number(props.account.login), name: form.name, connectionId: '2' }
          : { login: Number(props.account.login), name: form.name },
      })
      if (!res.success) {
        error.value = 'Failed to update account name'
        return
      }

      // Cache in localStorage for UI display
      if (form.name) {
        localStorage.setItem(storageKey, form.name)
      }
      else {
        localStorage.removeItem(storageKey)
      }
    }

    // Save leverage
    if (form.leverage !== originalLeverage && props.account.loginSid) {
      const res = await authFetch<ResultDefinition>(`${API_BASE}/accounts/change/leverage`, {
        method: 'POST',
        body: {
          loginSid: props.account.loginSid,
          leverage: Number(form.leverage),
        } as ChangeLeverageRequest,
      })
      if (res.result === false) {
        error.value = res.message || 'Failed to update leverage'
        return
      }
    }
    emit('saved')
  }
  catch (e: any) {
    const data = e?.data
    // Parse FXBO Symfony error format
    if (data?.errors) {
      if (Array.isArray(data.errors)) {
        error.value = data.errors[0] || data.message || 'Failed to update account'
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
          error.value = data.message || 'Failed to update account'
        }
      }
      else {
        error.value = data.message || 'Failed to update account'
      }
    }
    else {
      error.value = data?.message || e?.message || 'Failed to update account'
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
              EDIT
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
              <div class="flex items-center gap-0.5">
                <span class="w-[100px] text-sm font-normal text-[#9FA6B4]">Currency</span>
                <span class="text-sm font-medium text-[#A3E5D9]">{{ account.currency || 'USD' }}</span>
              </div>
            </div>
          </div>

          <!-- Form -->
          <div class="flex flex-col gap-4">
            <!-- Account Name -->
            <div class="flex flex-col gap-1">
              <label class="text-sm text-white">Account Name</label>
              <GradientInput
                v-model="form.name"
                placeholder="Input Account Name"
              />
            </div>

            <!-- Leverage -->
            <div class="flex flex-col gap-1">
              <label class="text-sm text-white">Leverage</label>
              <GradientSelect v-model="form.leverage">
                <option
                  v-for="lev in leverageOptions"
                  :key="lev"
                  :value="String(lev)"
                  class="bg-cnx-dark text-white"
                >
                  1:{{ lev }}
                </option>
              </GradientSelect>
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
              :disabled="!hasChanges || submitting"
              @click="handleSave"
            >
              {{ submitting ? 'Saving...' : 'Save' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
