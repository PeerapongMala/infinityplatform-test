<script setup lang="ts">

interface Props {
  accountId: string
  isDemo?: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  close: []
  confirmed: []
}>()

const { authFetch } = useAuthFetch()

const submitting = ref(false)
const error = ref<string | null>(null)

// Lock body scroll when modal is open
onMounted(() => document.body.style.overflow = 'hidden')
onUnmounted(() => document.body.style.overflow = '')

const handleDelete = async () => {
  if (submitting.value) return
  submitting.value = true
  error.value = null

  try {
    const res = await $fetch('/api/mt5/account/delete', {
      method: 'POST',
      body: props.isDemo
        ? { login: Number(props.accountId), connectionId: '2' }
        : { login: Number(props.accountId) },
    })
    emit('confirmed')
  }
  catch (e: any) {
    const data = e?.data
    if (data?.errors) {
      if (Array.isArray(data.errors)) {
        error.value = data.errors[0] || data.message || 'Failed to delete account'
      }
      else {
        error.value = data.message || 'Failed to delete account'
      }
    }
    else {
      error.value = data?.message || e?.message || 'Failed to delete account'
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
        <div class="flex w-full max-w-full md:max-w-[604px] mx-4 flex-col items-center gap-6 md:gap-9 rounded-2xl md:rounded-[36px] bg-[rgba(0,71,80,0.2)] p-6 md:p-9 backdrop-blur-[17px]">
          <!-- Content -->
          <div class="flex w-full flex-col items-center gap-6">
            <!-- Trash Icon -->
            <svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60" fill="none">
              <path d="M22.5 7.5H37.5M7.5 15H52.5M47.5 15L45.7468 41.2982C45.4837 45.2438 45.3522 47.2167 44.5 48.7125C43.7498 50.0295 42.6181 51.0882 41.2542 51.7492C39.7049 52.5 37.7277 52.5 33.7734 52.5H26.2266C22.2723 52.5 20.2951 52.5 18.7458 51.7492C17.3819 51.0882 16.2502 50.0295 15.5 48.7125C14.6478 47.2167 14.5163 45.2438 14.2532 41.2982L12.5 15M25 26.25V38.75M35 26.25V38.75" stroke="#FF4E45" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>

            <!-- Title -->
            <h2 class="text-2xl font-semibold text-white">
              DELETE ACCOUNT?
            </h2>

            <!-- Description -->
            <p class="text-center text-sm leading-[18px] text-white">
              This will permanently delete your account and remove your data.<br />
              This action can't be undone.
            </p>
          </div>

          <!-- Error -->
          <div
            v-if="error"
            class="w-full rounded-xl border border-cnx-error/30 bg-cnx-error/10 px-4 py-3 text-sm text-cnx-error"
          >
            {{ error }}
          </div>

          <!-- Footer -->
          <div class="flex w-full gap-6 border-t border-[#002F35] pt-6">
            <button
              class="flex h-10 flex-1 items-center justify-center rounded-xl border border-[#A3E5D9] text-sm font-semibold text-white transition-colors hover:bg-white/5"
              :disabled="submitting"
              @click="emit('close')"
            >
              Cancel
            </button>
            <button
              class="flex h-10 flex-1 items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-60"
              :disabled="submitting"
              @click="handleDelete"
            >
              {{ submitting ? 'Deleting...' : 'Delete account' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
