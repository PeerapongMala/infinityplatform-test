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
    try { await sendPin() } catch (e) { console.warn('sendPin failed, PIN may have been sent automatically:', e) }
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
            I confirm that I have read and agree to the
            <a href="#" class="text-cnx-primary-light font-medium underline">Terms of Service</a> and
            <a href="#" class="text-cnx-primary-light font-medium underline">Services Agreement</a>. 
           
          </span>
        </div>
        <div class="flex gap-4 items-start">
          <Checkbox
            v-model="acceptPromotions"
            :disabled="loading"
            class="mt-0.5 size-5 shrink-0 rounded-[6px] border-cnx-primary-light data-[state=checked]:bg-cnx-primary-light data-[state=checked]:border-cnx-primary-light data-[state=checked]:text-cnx-primary-dark"
          />
          <span class="text-sm text-white leading-[18px]">
            I acknowledge and accept the
            <a href="#" class="text-cnx-primary-light font-medium underline">Privacy Policy</a>,
            <a href="#" class="text-cnx-primary-light font-medium underline">Confidentiality Policy</a> and
            <a href="#" class="text-cnx-primary-light font-medium underline">Conflicts of Interest Policy</a>.
          </span>
        </div>
        <div class="flex gap-4 items-start">
          <Checkbox
            v-model="acceptDisclaimer"
            :disabled="loading"
            class="mt-0.5 size-5 shrink-0 rounded-[6px] border-cnx-primary-light data-[state=checked]:bg-cnx-primary-light data-[state=checked]:border-cnx-primary-light data-[state=checked]:text-cnx-primary-dark"
          />
          <span class="text-sm text-white leading-[18px]">
             I confirm that I have read and understood the 
            <a href="#" class="text-cnx-primary-light font-medium underline">Complaint Handling Policy</a>.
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
            I confirm that I have read and agree to the
            <a href="#" class="text-cnx-primary-light font-medium underline">Terms of Service</a>,
            <a href="#" class="text-cnx-primary-light font-medium underline">Legal Notices</a>,
            <a href="#" class="text-cnx-primary-light font-medium underline">Copyright Notice</a>,
            <a href="#" class="text-cnx-primary-light font-medium underline">Privacy &amp; Cookie Policy</a>, and
            <a href="#" class="text-cnx-primary-light font-medium underline">AML/CTF/KYC Policy</a>.
          </span>
        </div>
        <div class="flex gap-4 items-start">
          <Checkbox
            v-model="acceptPromotions"
            :disabled="loading"
            class="mt-0.5 size-5 shrink-0 rounded-[6px] border-cnx-primary-light data-[state=checked]:bg-cnx-primary-light data-[state=checked]:border-cnx-primary-light data-[state=checked]:text-cnx-primary-dark"
          />
          <span class="text-sm text-white leading-[18px] text-justify">
             I acknowledge and accept the terms related to promotions and campaigns.
            <a href="#" class="text-cnx-primary-light font-medium underline">First Deposit Bonus 40% 2026</a>,
            <a href="#" class="text-cnx-primary-light font-medium underline">Stack Up Point 2026</a>.
          </span>
        </div>
        <div class="flex gap-4 items-start">
          <Checkbox
            v-model="acceptDisclaimer"
            :disabled="loading"
            class="mt-0.5 size-5 shrink-0 rounded-[6px] border-cnx-primary-light data-[state=checked]:bg-cnx-primary-light data-[state=checked]:border-cnx-primary-light data-[state=checked]:text-cnx-primary-dark"
          />
          <span class="text-sm text-white leading-[18px] text-justify">
            I confirm that I have read and understood the regulatory and jurisdictional disclaimer.
The Company does not intend to display its website, provide services, or offer its products to people in countries where doing so would violate their national regulatory framework. When a user accesses our Online trading Facility, such as our website, trading platforms and others, from a country with or without prohibited access to this website, it is the user's responsibility to use the Online trading Facility under his/her local laws or regulations. By clicking “Continue" to enter this website, you confirm that you have read and understood this notification and you are visiting this website and Connext L.L.C on your own initiative, without any support and/or encouragement from Connext L.L.C.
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
