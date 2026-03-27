<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next'

definePageMeta({ layout: 'default', middleware: 'auth' })

const { isAuthenticated } = useAuth()

const {
  user,
  profileExtended,
  loading,
  profileStatuses,
  personalDetails,
  notificationItems,
  securityOptions,
  emailChangePending,
  setEmailChangePending,
  mobileChangePending,
  setMobileChangePending,
  handleSecurityToggle,
  saveNotificationPreferences,
  initProfile,
} = useProfile()

const requireNewEmailVerification = computed(
  () => profileExtended.value?.configurations?.changeEmailVerification ?? false,
)

const isInitialized = ref(false)
const activeTab = ref('personal-details')
const showChangePassword = ref(false)
const showChangeEmail = ref(false)
const showChangeMobile = ref(false)
const showChangeLanguage = ref(false)

const tabs = [
  { id: 'personal-details', label: 'Personal Details' },
  { id: 'notification', label: 'Notification' },
  { id: 'security', label: 'Security' },
]

const activeTabLabel = computed(
  () => tabs.find(t => t.id === activeTab.value)?.label ?? ''
)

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

const onSecurityToggle = async (id: string, value: boolean) => {
  await handleSecurityToggle(id, value)
}
</script>

<template>
  <div class="w-full overflow-hidden bg-gradient-to-t from-cnx-dark to-[#242424]">
    <!-- Breadcrumbs only (no large title per Figma) -->
    <nav class="flex items-center gap-0.5 px-3 pt-4 md:px-6 md:pt-6">
      <NuxtLink to="/" class="text-xs text-[#707A8F] hover:text-white/70 transition-colors">Home</NuxtLink>
      <ChevronRight class="size-4 shrink-0 text-[#707A8F]" :stroke-width="1.5" />
      <NuxtLink to="/profile" class="text-xs text-[#707A8F] hover:text-white/70 transition-colors">Profile</NuxtLink>
      <ChevronRight class="size-4 shrink-0 text-[#707A8F]" :stroke-width="1.5" />
      <span class="text-xs font-semibold text-[#606E80]">Profile</span>
    </nav>

    <!-- Loading State -->
    <div v-if="loading || !user" class="flex items-center justify-center py-12">
      <div class="text-cnx-gray-light">Loading...</div>
    </div>

    <template v-else>
      <!-- Profile Card -->
      <div class="px-3 mt-4 flex justify-center md:px-4">
        <div class="w-full md:w-4/5">
          <ProfileCard
            :first-name="user.firstName ?? ''"
            :last-name="user.lastName ?? ''"
            :client-id="String(user.cid || user.id || '')"
            :statuses="profileStatuses"
          />
        </div>
      </div>

      <!-- Tab Section -->
      <div class="flex justify-center px-3 mt-4 mb-8 md:px-4">
        <div class="w-full md:w-4/5 flex flex-col md:flex-row gap-4 md:items-start">
          <!-- Mobile Horizontal Tab Bar -->
          <div class="flex gap-1 rounded-xl border border-white/10 p-1 md:hidden">
            <button
              v-for="tab in tabs"
              :key="'m-' + tab.id"
              class="flex-1 rounded-lg py-2 text-center text-xs font-medium transition-colors"
              :class="activeTab === tab.id
                ? 'bg-gradient-to-r from-cnx-tab-active-start to-cnx-tab-active-end text-white'
                : 'text-cnx-gray-light hover:text-white'"
              @click="activeTab = tab.id"
            >
              {{ tab.label }}
            </button>
          </div>

          <!-- Desktop Left Tab Nav (separate frame, self-sizing) -->
          <div class="hidden md:block w-[192px] shrink-0 rounded-xl overflow-hidden border border-white/10 bg-transparent">
            <button
              v-for="tab in tabs"
              :key="tab.id"
              class="w-full px-5 py-4 text-left text-sm font-medium transition-colors"
              :class="activeTab === tab.id
                ? 'bg-gradient-to-r from-cnx-tab-active-start to-cnx-tab-active-end text-white'
                : 'text-cnx-gray-light hover:text-white hover:bg-white/5'"
              @click="activeTab = tab.id"
            >
              {{ tab.label }}
            </button>
          </div>

          <!-- Right Content (separate frame) -->
          <div class="flex-1 rounded-xl border border-white/10 bg-transparent p-3 md:p-5 min-h-0 md:min-h-[320px]">
            <!-- Personal Details -->
            <ProfilePersonalDetails
              v-if="activeTab === 'personal-details'"
              :details="personalDetails"
              :email-change-pending="emailChangePending"
              :mobile-change-pending="mobileChangePending"
              @change-password="showChangePassword = true"
              @change-email="showChangeEmail = true"
              @change-phone="showChangeMobile = true"
              @change-language="showChangeLanguage = true"
            />

            <!-- Notification -->
            <ProfileNotificationPreferences
              v-else-if="activeTab === 'notification'"
              :items="notificationItems"
              @toggle="saveNotificationPreferences"
            />

            <!-- Security -->
            <ProfileSecurity
              v-else-if="activeTab === 'security'"
              :options="securityOptions"
              @toggle="onSecurityToggle"
            />
          </div>
        </div>
      </div>
    </template>
  </div>

  <!-- Change Password Modal -->
  <ProfileChangePasswordModal
    v-if="showChangePassword"
    @close="showChangePassword = false"
    @saved="showChangePassword = false"
  />

  <!-- Change Email Modal -->
  <ProfileChangeEmailModal
    v-if="showChangeEmail"
    :current-email="personalDetails?.email ?? ''"
    :require-new-email-verification="requireNewEmailVerification"
    @saved="setEmailChangePending()"
    @close="showChangeEmail = false"
  />

  <!-- Change Mobile Modal -->
  <ProfileChangeMobileModal
    v-if="showChangeMobile"
    :current-phone="personalDetails?.mobileNumber ?? ''"
    @saved="setMobileChangePending()"
    @close="showChangeMobile = false"
  />

  <!-- Change Language Modal -->
  <ProfileChangeLanguageModal
    v-if="showChangeLanguage"
    :current-language="personalDetails?.language ?? ''"
    @close="showChangeLanguage = false; initProfile()"
  />
</template>
