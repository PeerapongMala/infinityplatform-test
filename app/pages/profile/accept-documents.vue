<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next'

definePageMeta({ middleware: 'auth' })

const { t } = useI18n()
const { fetchProfileExtended } = useProfile()
const {
  documents,
  groupedDocuments,
  loading: docsLoading,
  error: docsError,
  acceptedMap,
  allAccepted,
  toggleAccept,
  fetchDocuments,
  acceptDocuments,
} = useCompanyDocuments()

const submitting = ref(false)

onMounted(() => {
  fetchDocuments()
})

async function handleConfirm() {
  if (!allAccepted.value) return
  submitting.value = true
  try {
    await acceptDocuments()
    // Re-fetch profile to clear blocker
    await fetchProfileExtended().catch(() => {})
    // Navigate to next step (middleware will redirect if more blockers)
    navigateTo('/account/summary')
  }
  catch {
    // error displayed via docsError ref
  }
  finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="min-h-[calc(100vh-64px)] bg-gradient-to-b from-cnx-page-bg-start to-cnx-page-bg-end">
    <!-- Breadcrumbs -->
    <nav class="flex items-center gap-0.5 px-3 pt-4 md:px-6 md:pt-6">
      <NuxtLink to="/" class="text-xs text-[#707A8F] hover:text-white/70 transition-colors">{{ t('common.home') }}</NuxtLink>
      <ChevronRight class="size-4 shrink-0 text-[#707A8F]" :stroke-width="1.5" />
      <NuxtLink to="/profile" class="text-xs text-[#707A8F] hover:text-white/70 transition-colors">{{ t('common.profile') }}</NuxtLink>
      <ChevronRight class="size-4 shrink-0 text-[#707A8F]" :stroke-width="1.5" />
      <span class="text-xs font-semibold text-[#606E80]">{{ t('account.acceptDocuments.title') }}</span>
    </nav>

    <div class="flex flex-col items-center px-3 md:px-6 pt-6 pb-10">
      <div class="w-full max-w-[762px]">
        <!-- Title -->
        <h1 class="text-2xl font-bold text-white uppercase tracking-wide mb-2">{{ t('account.acceptDocuments.title') }}</h1>
        <p class="text-sm text-white/60 mb-8">{{ t('account.acceptDocuments.message') }}</p>

        <!-- Documents Card -->
        <div class="rounded-2xl border border-cnx-card-border bg-[rgba(0,71,80,0.2)] p-4 md:p-6">
          <!-- Loading -->
          <div v-if="docsLoading && documents.length === 0" class="flex items-center justify-center py-12">
            <div class="size-8 rounded-full border-[3px] border-[#195850]/40 border-t-[#35BEAD] animate-spin" />
          </div>

          <!-- Grouped documents list -->
          <!-- No documents to accept -->
          <template v-if="groupedDocuments.length === 0">
            <div class="flex flex-col items-center justify-center py-8 gap-4">
              <p class="text-sm text-white/60">{{ t('account.acceptDocuments.noDocuments') }}</p>
              <NuxtLink
                to="/account/summary"
                class="flex h-10 items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end px-8 text-sm font-semibold text-white transition-all hover:brightness-110"
              >
                {{ t('account.acceptDocuments.continue') }}
              </NuxtLink>
            </div>
          </template>

          <!-- Documents list -->
          <template v-else>
            <div class="flex flex-col gap-5">
              <div v-for="(group, index) in groupedDocuments" :key="index" class="flex gap-4 items-start">
                <Checkbox
                  :model-value="group.ids.every(id => acceptedMap[id])"
                  :disabled="docsLoading || submitting"
                  class="mt-0.5 size-5 shrink-0 rounded-[6px] border-cnx-primary-light data-[state=checked]:bg-cnx-primary-light data-[state=checked]:border-cnx-primary-light data-[state=checked]:text-cnx-primary-dark"
                  @update:model-value="(val: boolean | 'indeterminate') => group.ids.forEach(id => toggleAccept(id, val === true))"
                />
                <span class="text-sm text-white leading-[18px] text-justify" v-html="group.text" />
              </div>
            </div>

            <!-- Error -->
            <div
              v-if="docsError"
              class="mt-4 rounded-xl border border-cnx-error/30 bg-cnx-error/10 px-4 py-3 text-sm text-cnx-error"
            >
              {{ docsError }}
            </div>

            <!-- Confirm Button -->
            <div class="mt-6">
              <button
                type="button"
                class="flex h-12 w-full items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100"
                :disabled="!allAccepted || submitting"
                @click="handleConfirm"
              >
                <template v-if="submitting">
                  <div class="size-5 rounded-full border-2 border-white/40 border-t-white animate-spin mr-2" />
                </template>
                {{ t('account.acceptDocuments.confirm') }}
              </button>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>
