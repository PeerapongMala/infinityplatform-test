<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next'

definePageMeta({ layout: 'default', middleware: 'auth' })

const { t } = useI18n()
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

const activeTab = ref('personal-details')
const showChangePassword = ref(false)
const showChangeEmail = ref(false)
const showChangeMobile = ref(false)
const showChangeLanguage = ref(false)

const tabs = computed(() => [
  { id: 'personal-details', label: t('profile.tabs.personalDetails') },
  { id: 'notification', label: t('profile.tabs.notification') },
])

const activeTabLabel = computed(
  () => tabs.value.find(tab => tab.id === activeTab.value)?.label ?? ''
)

// Layout (default.vue) already calls initProfile() on auth.
// Only re-fetch if user data is missing (e.g. direct navigation).
onMounted(async () => {
  if (isAuthenticated.value && !user.value) {
    await initProfile().catch(() => {})
  }
})

const onSecurityToggle = async (id: string, value: boolean) => {
  await handleSecurityToggle(id, value)
}
</script>

<template>
  <div class="w-full min-h-[calc(100vh-64px)] overflow-hidden bg-gradient-to-b from-[#161616] to-[#05191d]">
    <!-- Breadcrumbs only (no large title per Figma) -->
    <nav class="flex items-center gap-0.5 px-3 pt-4 md:px-6 md:pt-6">
      <NuxtLink to="/" class="text-xs text-[#707A8F] hover:text-white/70 transition-colors">{{ t('profile.breadcrumb.home') }}</NuxtLink>
      <ChevronRight class="size-4 shrink-0 text-[#707A8F]" :stroke-width="1.5" />
      <NuxtLink to="/profile" class="text-xs text-[#707A8F] hover:text-white/70 transition-colors">{{ t('profile.breadcrumb.profile') }}</NuxtLink>
      <ChevronRight class="size-4 shrink-0 text-[#707A8F]" :stroke-width="1.5" />
      <span class="text-xs font-semibold text-[#606E80]">{{ t('profile.breadcrumb.profile') }}</span>
    </nav>

    <!-- Loading State -->
    <div v-if="loading || !user" class="flex items-center justify-center py-12">
      <div class="text-cnx-gray-light">{{ t('profile.loading') }}</div>
    </div>

    <template v-else>
      <!-- Profile Card -->
      <div class="px-3 mt-4 flex justify-center md:px-4">
        <div class="w-full xl:w-4/5">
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
        <div class="w-full xl:w-4/5 flex flex-col xl:flex-row gap-6 xl:items-start">
          <!-- Mobile/Tablet Horizontal Tab Bar -->
          <div class="flex gap-1 rounded-xl border border-cnx-card-border p-1 xl:hidden">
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
          <div class="hidden xl:block w-[240px] shrink-0 rounded-2xl overflow-hidden border border-cnx-card-border bg-gradient-to-r from-[rgba(19,52,56,0.6)] to-[rgba(35,37,38,0.6)]">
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
          <div class="flex-1 rounded-2xl border border-cnx-card-border bg-gradient-to-r from-[rgba(19,52,56,0.6)] to-[rgba(35,37,38,0.6)] p-4 xl:p-6 min-h-0 xl:min-h-[320px]">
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
