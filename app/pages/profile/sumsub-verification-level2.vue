<script setup lang="ts">
import { ChevronRight, Loader2, AlertCircle, CheckCircle2 } from 'lucide-vue-next'

definePageMeta({ middleware: 'auth' })

const { t } = useI18n()
const { isAuthenticated } = useAuth()
const { user, initProfile, fetchSumsubAccessToken, fetchProfileExtended } = useProfile()

// Page state
const isInitialized = ref(false)
const sdkLoading = ref(true)
const sdkError = ref<string | null>(null)
const verificationComplete = ref(false)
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

/**
 * Initialize the Sumsub Web SDK for Level 2 verification
 * Always loads SDK regardless of Level 1 status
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
      console.error('[Sumsub L2] SDK error:', error)
      sdkError.value = t('sumsubLevel2.error')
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
      }
    })
    .build()

    sdkInstance.launch('#sumsub-level2-container')
    sdkLoading.value = false
  }
  catch (e: any) {
    console.error('[Sumsub L2] Init error:', e)
    sdkError.value = t('sumsubLevel2.error')
    sdkLoading.value = false
  }
}

async function handleVerificationApproved() {
  verificationComplete.value = true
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
  verificationRejected.value = false
  initSumsubSdk()
}

function destroySdk() {
  if (sdkInstance) {
    sdkInstance.destroy()
    sdkInstance = null
  }
}

// Init SDK when user loaded + container ready — always load, skip Level 1 check
watch([() => user.value, sdkContainerRef], ([usr, container]) => {
  if (usr && container && !verificationComplete.value && !verificationRejected.value && !sdkInstance) {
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
    <nav class="flex items-center gap-0.5 px-4 md:px-6 pt-5">
      <NuxtLink to="/" class="text-xs text-[#707A8F] hover:text-white/70 transition-colors">{{ t('common.home') }}</NuxtLink>
      <ChevronRight class="size-4 shrink-0 text-[#707A8F]" :stroke-width="1.5" />
      <NuxtLink to="/profile" class="text-xs text-[#707A8F] hover:text-white/70 transition-colors">{{ t('common.profile') }}</NuxtLink>
      <ChevronRight class="size-4 shrink-0 text-[#707A8F]" :stroke-width="1.5" />
      <span class="text-xs font-semibold text-[#606E80]">{{ t('sumsubLevel2.breadcrumb') }}</span>
    </nav>

    <div class="px-4 md:px-6 mt-4 mb-10">
      <!-- Info banner -->
      <div class="mb-4 rounded-lg bg-[#F59E0B]/10 border border-[#F59E0B]/30 px-4 py-3">
        <p class="text-sm text-[#F59E0B]">{{ t('sumsubLevel2.infoBanner') }}</p>
      </div>

      <!-- Loading profile -->
      <div v-if="!user" class="flex items-center justify-center py-12">
        <Loader2 class="size-6 animate-spin text-cnx-teal" />
      </div>

      <!-- Verification Complete -->
      <div
        v-else-if="verificationComplete"
        class="flex flex-col items-center justify-center gap-4 rounded-2xl border border-cnx-primary-light/20 bg-[#0d2a2e]/50 py-16"
      >
        <div class="flex size-16 items-center justify-center rounded-full bg-cnx-success/10">
          <CheckCircle2 class="size-8 text-cnx-success" />
        </div>
        <h2 class="text-lg font-bold text-white">{{ t('sumsubLevel2.completeTitle') }}</h2>
        <p class="text-sm text-white/60">{{ t('sumsubLevel2.completeMessage') }}</p>
        <NuxtLink
          to="/funds/deposit"
          class="mt-2 flex h-10 items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end px-8 text-sm font-semibold text-white transition-all hover:brightness-110"
        >
          {{ t('sumsubLevel2.goToDeposit') }}
        </NuxtLink>
      </div>

      <!-- Verification Rejected -->
      <div
        v-else-if="verificationRejected"
        class="flex flex-col items-center justify-center gap-4 rounded-2xl border border-cnx-error/20 bg-[#0d2a2e]/50 py-16"
      >
        <div class="flex size-16 items-center justify-center rounded-full bg-cnx-error/10">
          <AlertCircle class="size-8 text-cnx-error" />
        </div>
        <h2 class="text-lg font-bold text-white">{{ t('sumsubLevel2.rejectedTitle') }}</h2>
        <p v-if="rejectionComment" class="text-sm text-white/60 max-w-md text-center">{{ rejectionComment }}</p>
        <p v-else class="text-sm text-white/60 max-w-md text-center">{{ t('sumsubLevel2.rejectedMessage') }}</p>
        <button
          class="mt-2 flex h-10 items-center justify-center rounded-xl border border-[#A3E5D9] px-8 text-sm font-semibold text-white transition-all hover:bg-[#A3E5D9]/10"
          @click="retryInit"
        >
          {{ t('sumsubLevel2.tryAgain') }}
        </button>
      </div>

      <!-- Error state -->
      <div
        v-else-if="sdkError && !sdkLoading"
        class="flex flex-col items-center justify-center gap-4 rounded-2xl border border-cnx-error/20 bg-[#0d2a2e]/50 py-16"
      >
        <div class="flex size-16 items-center justify-center rounded-full bg-cnx-error/10">
          <AlertCircle class="size-8 text-cnx-error" />
        </div>
        <h2 class="text-lg font-bold text-white">{{ t('sumsubLevel2.errorTitle') }}</h2>
        <p class="text-sm text-white/60 max-w-md text-center">{{ sdkError }}</p>
        <button
          class="mt-2 flex h-10 items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end px-8 text-sm font-semibold text-white transition-all hover:brightness-110"
          @click="retryInit"
        >
          {{ t('sumsubLevel2.tryAgain') }}
        </button>
      </div>

      <!-- SDK container — always loads for Level 2 -->
      <div v-else class="relative min-h-[calc(100vh-220px)]">
        <div
          v-if="sdkLoading"
          class="absolute inset-0 flex items-center justify-center rounded-2xl bg-[#0d2a2e]/50"
        >
          <div class="flex flex-col items-center gap-3">
            <Loader2 class="size-8 animate-spin text-cnx-teal" />
            <p class="text-sm text-white/60">{{ t('sumsubLevel2.loading') }}</p>
          </div>
        </div>
        <!-- Sumsub SDK mounts here -->
        <div id="sumsub-level2-container" ref="sdkContainerRef" class="w-full" />
      </div>
    </div>
  </div>
</template>
