<script setup lang="ts">
import { ChevronRight, Loader2, AlertCircle, CheckCircle2 } from 'lucide-vue-next'

definePageMeta({ middleware: 'auth' })

const { t } = useI18n()
const { isAuthenticated } = useAuth()
const { user, isKycApproved, setKycLocalApproved, initProfile, fetchSumsubAccessToken, fetchProfileExtended } = useProfile()

// Page state
const isInitialized = ref(false)
const sdkLoading = ref(true)
const sdkError = ref<string | null>(null)
const verificationRejected = ref(false)
const rejectionComment = ref<string | null>(null)
const sdkContainerRef = ref<HTMLElement | null>(null)

let sdkInstance: any = null

// Init profile
watch(isAuthenticated, async (authenticated) => {
  if (authenticated && !isInitialized.value) {
    isInitialized.value = true
    await initProfile().catch(() => {})
  }
}, { immediate: true })

onMounted(async () => {
  if (isAuthenticated.value && !isInitialized.value) {
    isInitialized.value = true
    await initProfile().catch(() => {})
  }
})

// If already KYC approved, no need to show SDK
// (isKycApproved is checked directly in template)

/**
 * Initialize the Sumsub Web SDK
 */
async function initSumsubSdk() {
  if (!sdkContainerRef.value) return

  sdkLoading.value = true
  sdkError.value = null

  try {
    const accessToken = await fetchSumsubAccessToken()

    // Dynamic import to prevent SSR errors
    const { default: snsWebSdk } = await import('@sumsub/websdk')

    sdkInstance = snsWebSdk.init(
      accessToken,
      // Token refresh callback
      () => fetchSumsubAccessToken(),
    )
    .withConf({
      lang: 'en',
      email: user.value?.email ?? undefined,
      phone: user.value?.phone ?? undefined,
    })
    .withOptions({
      addViewportTag: false,
      adaptIframeHeight: true,
    })
    .on('onError' as any, (error: unknown) => {
      console.error('[Sumsub] SDK error:', error)
      sdkError.value = t('sumsub.verificationError')
    })
    .onMessage((type: string, payload: unknown) => {
      if (type === 'idCheck.onApplicantStatusChanged') {
        const data = payload as Record<string, any>
        const answer = data?.reviewResult?.reviewAnswer
        const rejectType = data?.reviewResult?.reviewRejectType

        if (answer === 'GREEN') {
          handleVerificationApproved()
        } else if (answer === 'RED' && rejectType === 'FINAL') {
          handleVerificationRejected(data?.reviewResult?.moderationComment)
        }
        // RED + RETRY → ไม่ทำอะไร ปล่อย widget จัดการเอง
      }
    })
    .build()

    sdkInstance.launch('#sumsub-websdk-container')
    sdkLoading.value = false
  }
  catch (e: any) {
    console.error('[Sumsub] Init error:', e)
    sdkError.value = t('common.genericError')
    sdkLoading.value = false
  }
}

async function handleVerificationApproved() {
  setKycLocalApproved(true)
  destroySdk()
  await fetchProfileExtended().catch(() => {})
}

function handleVerificationRejected(comment?: string) {
  verificationRejected.value = true
  rejectionComment.value = comment || null
  destroySdk()
}

function retryInit() {
  destroySdk()
  initSumsubSdk()
}

function destroySdk() {
  if (sdkInstance) {
    sdkInstance.destroy()
    sdkInstance = null
  }
}

// Init SDK when user loaded + container ready
watch([() => user.value, sdkContainerRef], ([usr, container]) => {
  if (usr && container && !verificationRejected.value && !isKycApproved.value && !sdkInstance) {
    initSumsubSdk()
  }
})

onBeforeUnmount(() => {
  destroySdk()
})
</script>

<template>
  <div class="w-full overflow-hidden bg-gradient-to-b from-[#161616] to-[#05191d]">
    <!-- Breadcrumbs -->
    <nav class="flex items-center gap-0.5 px-6 pt-6">
      <NuxtLink to="/" class="text-xs text-[#707A8F] hover:text-white/70 transition-colors">{{ t('common.home') }}</NuxtLink>
      <ChevronRight class="size-4 shrink-0 text-[#707A8F]" :stroke-width="1.5" />
      <NuxtLink to="/profile" class="text-xs text-[#707A8F] hover:text-white/70 transition-colors">{{ t('common.profile') }}</NuxtLink>
      <ChevronRight class="size-4 shrink-0 text-[#707A8F]" :stroke-width="1.5" />
      <span class="text-xs font-semibold text-[#606E80]">{{ t('sumsub.breadcrumb') }}</span>
    </nav>

    <div class="px-6 mt-6 mb-10">
      <!-- Loading profile -->
      <div v-if="!user" class="flex items-center justify-center py-12">
        <Loader2 class="size-6 animate-spin text-cnx-teal" />
      </div>

      <!-- KYC Approved -->
      <div
        v-else-if="isKycApproved"
        class="flex flex-col items-center justify-center gap-4 rounded-2xl border border-cnx-primary-light/20 bg-[#0d2a2e]/50 py-16"
      >
        <div class="flex size-16 items-center justify-center rounded-full bg-cnx-success/10">
          <CheckCircle2 class="size-8 text-cnx-success" />
        </div>
        <h2 class="text-lg font-bold text-white">{{ t('sumsub.completeTitle') }}</h2>
        <p class="text-sm text-white/60">{{ t('sumsub.completeMessage') }}</p>
        <NuxtLink
          to="/account/summary"
          class="mt-2 flex h-10 items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end px-8 text-sm font-semibold text-white transition-all hover:brightness-110"
        >
          {{ t('sumsub.goToAccounts') }}
        </NuxtLink>
      </div>

      <!-- Verification Rejected (FINAL) -->
      <div
        v-else-if="verificationRejected"
        class="flex flex-col items-center justify-center gap-4 rounded-2xl border border-cnx-error/20 bg-[#0d2a2e]/50 py-16"
      >
        <div class="flex size-16 items-center justify-center rounded-full bg-cnx-error/10">
          <AlertCircle class="size-8 text-cnx-error" />
        </div>
        <h2 class="text-lg font-bold text-white">{{ t('sumsub.rejectedTitle') }}</h2>
        <p v-if="rejectionComment" class="text-sm text-white/60 max-w-md text-center">{{ rejectionComment }}</p>
        <p v-else class="text-sm text-white/60 max-w-md text-center">{{ t('sumsub.rejectedMessage') }}</p>
        <NuxtLink
          to="/profile"
          class="mt-2 flex h-10 items-center justify-center rounded-xl border border-[#A3E5D9] px-8 text-sm font-semibold text-white transition-all hover:bg-[#A3E5D9]/10"
        >
          {{ t('sumsub.backToProfile') }}
        </NuxtLink>
      </div>

      <!-- Error state -->
      <div
        v-else-if="sdkError && !sdkLoading"
        class="flex flex-col items-center justify-center gap-4 rounded-2xl border border-cnx-error/20 bg-[#0d2a2e]/50 py-16"
      >
        <div class="flex size-16 items-center justify-center rounded-full bg-cnx-error/10">
          <AlertCircle class="size-8 text-cnx-error" />
        </div>
        <h2 class="text-lg font-bold text-white">{{ t('sumsub.errorTitle') }}</h2>
        <p class="text-sm text-white/60 max-w-md text-center">{{ sdkError }}</p>
        <button
          class="mt-2 flex h-10 items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end px-8 text-sm font-semibold text-white transition-all hover:brightness-110"
          @click="retryInit"
        >
          {{ t('sumsub.tryAgain') }}
        </button>
      </div>

      <!-- SDK container -->
      <div v-else class="relative min-h-[calc(100vh-160px)]">
        <!-- Loading overlay -->
        <div
          v-if="sdkLoading"
          class="absolute inset-0 flex items-center justify-center rounded-2xl bg-[#0d2a2e]/50"
        >
          <div class="flex flex-col items-center gap-3">
            <Loader2 class="size-8 animate-spin text-cnx-teal" />
            <p class="text-sm text-white/60">{{ t('sumsub.loading') }}</p>
          </div>
        </div>
        <!-- Sumsub SDK mounts here -->
        <div id="sumsub-websdk-container" ref="sdkContainerRef" class="w-full" />
      </div>
    </div>
  </div>
</template>
