<script setup lang="ts">
definePageMeta({ layout: 'auth', middleware: 'guest' })

const step = ref(1)
const devSkipped = ref(false)
const isDev = import.meta.dev
const route = useRoute()

const formData = reactive({
  nationality: '',
  country: '',
  firstName: '',
  middleName: '',
  lastName: '',
  email: '',
  phone: '',
  phoneCode: '+66',
  password: '',
  confirmPassword: '',
  affiliateCode: route.query.pid ? String(route.query.pid) : (route.query.lid ? String(route.query.lid) : ''),
  referralLinkId: route.query.lid ? Number(route.query.lid) : undefined as number | undefined,
  partnerId: route.query.pid ? Number(route.query.pid) : undefined as number | undefined,
})

function handleNext() {
  step.value++
}

function handleBack() {
  step.value--
}

// Dev mode: skip to any step without validation/API calls
function devGoToStep(n: number) {
  const { registrationToken } = useRegistration()

  // Fill mock data so downstream steps have what they need
  Object.assign(formData, {
    country: 'TH',
    firstName: 'Dev',
    middleName: '',
    lastName: 'Test',
    email: 'dev@test.com',
    phone: '0812345678',
    phoneCode: '+66',
    password: useRuntimeConfig().public.devAuthPassword || 'Test1234!',
    confirmPassword: useRuntimeConfig().public.devAuthPassword || 'Test1234!',
  })

  // PinCard checks for registrationToken — set a fake one
  registrationToken.value = 'dev-skip-token'

  devSkipped.value = true
  step.value = n
}
</script>

<template>
  <div class="max-w-[604px] w-full px-0 pt-0 sm:pt-[60px] pb-0 sm:pb-[100px]">
    <div class="backdrop-blur-[17px] bg-[rgba(0,71,80,0.2)] rounded-[32px] sm:rounded-[48px] pt-[32px] pb-[56px] px-6 sm:p-12 w-full">
      <AuthRegisterFormCard
        v-if="step === 1"
        v-model="formData"
        @next="handleNext"
      />

      <AuthRegisterPinCard
        v-else-if="step === 2"
        @back="handleBack"
        @confirm="handleNext"
      />

      <AuthRegisterSuccessCard
        v-else-if="step === 3"
        :email="formData.email"
        :password="formData.password"
        :dev-skip="devSkipped"
        @next="handleNext"
      />

      <AuthRegisterDocumentsCard
        v-else-if="step === 4"
        @confirm="handleNext"
      />
    </div>
    <!-- Dev step skipper (dev mode only, stripped from production build) -->
    <div
      v-if="isDev"
      class="fixed bottom-4 left-4 z-50 flex gap-1 rounded-lg bg-gray-900/90 p-2 text-xs text-white shadow-lg backdrop-blur"
    >
      <span class="self-center px-1 font-mono text-gray-400">DEV</span>
      <button
        v-for="n in 4"
        :key="n"
        class="rounded px-2.5 py-1.5 font-mono transition-colors"
        :class="step === n ? 'bg-cnx-teal text-gray-900' : 'bg-gray-700 hover:bg-gray-600'"
        @click="devGoToStep(n)"
      >
        {{ n }}
      </button>
    </div>
  </div>
</template>
