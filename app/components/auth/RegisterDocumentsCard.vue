<script setup lang="ts">
import connextLogoWhite from '~/assets/images/connext-logo-white.png'

const emit = defineEmits<{
  confirm: []
}>()

const { t } = useI18n()
const { resetRegistration } = useRegistration()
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
    resetRegistration()
    navigateTo('/account/summary')
  }
  catch {
    // error is displayed via docsError ref from composable
  }
  finally {
    submitting.value = false
  }
}
</script>

<template>
  <div>
    <!-- Header: Logo + Language -->
    <div class="flex items-center justify-between mb-4">
      <img :src="connextLogoWhite" alt="Connext" class="h-8 w-auto" />
      <AuthLanguageSelector />
    </div>

    <!-- Heading -->
    <h1 class="font-semibold text-base sm:text-2xl text-white mb-6 leading-6 sm:leading-7">{{ t('register.heading') }}</h1>

    <!-- Policy Checkboxes -->
    <div class="flex flex-col gap-4 sm:gap-6 rounded-[32px] border border-white/10 backdrop-blur-[17px] bg-[rgba(0,71,80,0.2)] p-6 sm:border-none sm:backdrop-blur-none sm:bg-transparent sm:p-0 sm:rounded-none">
      <!-- Loading state -->
      <div v-if="docsLoading && documents.length === 0" class="flex items-center justify-center py-8">
        <div class="size-8 rounded-full border-[3px] border-[#195850]/40 border-t-[#35BEAD] animate-spin" />
      </div>

      <!-- Grouped documents list -->
      <template v-else>
        <div v-for="(group, index) in groupedDocuments" :key="index" class="flex gap-4 items-start">
          <Checkbox
            :model-value="group.ids.every(id => acceptedMap[id])"
            :disabled="docsLoading || submitting"
            class="mt-0.5 size-5 shrink-0 rounded-[6px] border-cnx-primary-light data-[state=checked]:bg-cnx-primary-light data-[state=checked]:border-cnx-primary-light data-[state=checked]:text-cnx-primary-dark"
            @update:model-value="(val: boolean | 'indeterminate') => group.ids.forEach(id => toggleAccept(id, val === true))"
          />
          <span class="text-sm text-white leading-[18px] text-justify" v-html="group.text" />
        </div>
      </template>

      <!-- Error message -->
      <p v-if="docsError" class="text-sm text-red-400">
        {{ docsError }}
      </p>
    </div>

    <!-- Button -->
    <div class="mt-6">
      <button
        type="button"
        class="w-full h-12 rounded-[14px] bg-gradient-to-b from-cnx-primary-dark to-cnx-teal text-white font-semibold text-base transition-opacity flex items-center justify-center"
        :class="!allAccepted || submitting ? 'opacity-40 cursor-not-allowed' : 'hover:opacity-90'"
        :disabled="!allAccepted || submitting"
        @click="handleConfirm"
      >
        <template v-if="submitting">
          <div class="size-5 rounded-full border-2 border-white/40 border-t-white animate-spin mr-2" />
        </template>
        {{ t('register.confirm') }}
      </button>
    </div>
  </div>
</template>
