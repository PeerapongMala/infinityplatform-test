<script setup lang="ts">
import connextLogoWhite from '~/assets/images/connext-logo-white.png'
import { getEntityType } from '~/data/countries'

const props = defineProps<{
  formData: {
    nationality: string
  }
}>()

const emit = defineEmits<{
  back: []
  confirm: []
}>()

const { t } = useI18n()
const { sendPin, loading } = useRegistration()

const acceptTerms = ref(false)
const acceptPromotions = ref(false)
const acceptDisclaimer = ref(false)
const errorMessage = ref('')

const allAccepted = computed(() =>
  acceptTerms.value && acceptPromotions.value && acceptDisclaimer.value,
)

const isSEY = computed(() => getEntityType(props.formData.nationality) === 'SEY')

async function handleConfirm() {
  if (!allAccepted.value) return

  errorMessage.value = ''

  try {
    // sendPin may fail if backend auto-sends PIN during registration
    try { await sendPin() } catch { /* PIN may have been sent automatically */ }
    emit('confirm')
  } catch (err: any) {
    errorMessage.value = err?.data?.message || err?.message || t('register.registerError')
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

    <!-- Error Message -->
    <div v-if="errorMessage" class="mb-4 p-3 rounded-lg bg-red-500/20 border border-red-500/40 text-red-200 text-sm">
      {{ errorMessage }}
    </div>

    <!-- Policy Checkboxes -->
    <div class="flex flex-col gap-4 sm:gap-6 rounded-[32px] backdrop-blur-[17px] bg-[rgba(0,71,80,0.2)] p-6 sm:backdrop-blur-none sm:bg-transparent sm:p-0 sm:rounded-none">
      <!-- SEY entity -->
      <template v-if="isSEY">
        <div class="flex gap-4 items-start">
          <Checkbox
            v-model="acceptTerms"
            :disabled="loading"
            class="mt-0.5 size-5 shrink-0 rounded-[6px] border-cnx-primary-light data-[state=checked]:bg-cnx-primary-light data-[state=checked]:border-cnx-primary-light data-[state=checked]:text-cnx-primary-dark"
          />
          <span class="text-sm text-white leading-[18px]">
            {{ t('register.agreement.seyTerms') }}
            <a href="#" class="text-cnx-primary-light font-medium underline">{{ t('register.agreement.termsOfService') }}</a> {{ t('register.agreement.and') }}
            <a href="#" class="text-cnx-primary-light font-medium underline">{{ t('register.agreement.servicesAgreement') }}</a>
          </span>
        </div>
        <div class="flex gap-4 items-start">
          <Checkbox
            v-model="acceptPromotions"
            :disabled="loading"
            class="mt-0.5 size-5 shrink-0 rounded-[6px] border-cnx-primary-light data-[state=checked]:bg-cnx-primary-light data-[state=checked]:border-cnx-primary-light data-[state=checked]:text-cnx-primary-dark"
          />
          <span class="text-sm text-white leading-[18px]">
            {{ t('register.agreement.seyPrivacy') }}
            <a href="#" class="text-cnx-primary-light font-medium underline">{{ t('register.agreement.privacyPolicy') }}</a>,
            <a href="#" class="text-cnx-primary-light font-medium underline">{{ t('register.agreement.confidentialityPolicy') }}</a> {{ t('register.agreement.and') }}
            <a href="#" class="text-cnx-primary-light font-medium underline">{{ t('register.agreement.conflictsPolicy') }}</a>
          </span>
        </div>
        <div class="flex gap-4 items-start">
          <Checkbox
            v-model="acceptDisclaimer"
            :disabled="loading"
            class="mt-0.5 size-5 shrink-0 rounded-[6px] border-cnx-primary-light data-[state=checked]:bg-cnx-primary-light data-[state=checked]:border-cnx-primary-light data-[state=checked]:text-cnx-primary-dark"
          />
          <span class="text-sm text-white leading-[18px]">
            {{ t('register.agreement.seyComplaint') }}
            <a href="#" class="text-cnx-primary-light font-medium underline">{{ t('register.agreement.complaintPolicy') }}</a>
          </span>
        </div>
      </template>

      <!-- SVG entity (default) -->
      <template v-else>
        <div class="flex gap-4 items-start">
          <Checkbox
            v-model="acceptTerms"
            :disabled="loading"
            class="mt-0.5 size-5 shrink-0 rounded-[6px] border-cnx-primary-light data-[state=checked]:bg-cnx-primary-light data-[state=checked]:border-cnx-primary-light data-[state=checked]:text-cnx-primary-dark"
          />
          <span class="text-sm text-white leading-[18px] text-justify">
            {{ t('register.agreement.svgTerms') }}
            <a href="#" class="text-cnx-primary-light font-medium underline">{{ t('register.agreement.termsOfService') }}</a>,
            <a href="#" class="text-cnx-primary-light font-medium underline">{{ t('register.agreement.legalNotices') }}</a>,
            <a href="#" class="text-cnx-primary-light font-medium underline">{{ t('register.agreement.copyrightNotice') }}</a>,
            <a href="#" class="text-cnx-primary-light font-medium underline">{{ t('register.agreement.privacyCookiePolicy') }}</a>{{ t('register.agreement.commaAnd') }}
            <a href="#" class="text-cnx-primary-light font-medium underline">{{ t('register.agreement.amlPolicy') }}</a>
          </span>
        </div>
        <div class="flex gap-4 items-start">
          <Checkbox
            v-model="acceptPromotions"
            :disabled="loading"
            class="mt-0.5 size-5 shrink-0 rounded-[6px] border-cnx-primary-light data-[state=checked]:bg-cnx-primary-light data-[state=checked]:border-cnx-primary-light data-[state=checked]:text-cnx-primary-dark"
          />
          <span class="text-sm text-white leading-[18px] text-justify">
            {{ t('register.agreement.svgPromotions') }}
            <a href="#" class="text-cnx-primary-light font-medium underline">{{ t('register.agreement.firstDepositBonus') }}</a>,
            <a href="#" class="text-cnx-primary-light font-medium underline">{{ t('register.agreement.stackUpPoint') }}</a>
          </span>
        </div>
        <div class="flex gap-4 items-start">
          <Checkbox
            v-model="acceptDisclaimer"
            :disabled="loading"
            class="mt-0.5 size-5 shrink-0 rounded-[6px] border-cnx-primary-light data-[state=checked]:bg-cnx-primary-light data-[state=checked]:border-cnx-primary-light data-[state=checked]:text-cnx-primary-dark"
          />
          <span class=”text-sm text-white leading-[18px] text-justify”>
            {{ t('register.agreement.svgDisclaimer') }}
            {{ t('register.agreement.disclaimerText') }}
          </span>
        </div>
      </template>
    </div>

    <!-- Buttons -->
    <div class="flex flex-col-reverse sm:flex-row gap-4 mt-6">
      <button
        type="button"
        class="w-full sm:flex-1 h-12 rounded-[14px] border border-cnx-primary-light text-white font-semibold text-base hover:bg-white/5 transition-colors"
        :disabled="loading"
        @click="emit('back')"
      >
        {{ t('register.back') }}
      </button>
      <button
        type="button"
        class="w-full sm:flex-1 h-12 rounded-[14px] bg-gradient-to-b from-cnx-primary-dark to-cnx-teal text-white font-semibold text-base transition-opacity flex items-center justify-center"
        :class="!allAccepted ? 'opacity-40 cursor-not-allowed' : loading ? 'cursor-wait' : 'hover:opacity-90'"
        :disabled="!allAccepted || loading"
        @click="handleConfirm"
      >
        <div v-if="loading" class="size-6 rounded-full border-[3px] border-[#195850]/40 border-t-[#35BEAD] animate-spin" />
        <span v-else>{{ t('register.confirm') }}</span>
      </button>
    </div>
  </div>
</template>
