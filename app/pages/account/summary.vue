<script setup lang="ts">
import { PageHeader } from "~/components/ui/page-header";
import AccountCard from "~/components/account/AccountCard.vue";
import AccountDetailModal from "~/components/account/AccountDetailModal.vue";
import AccountEditModal from "~/components/account/AccountEditModal.vue";
import AccountDeleteModal from "~/components/account/AccountDeleteModal.vue";
import AccountEditSuccessModal from "~/components/account/AccountEditSuccessModal.vue";
import AccountChangePasswordModal from "~/components/account/AccountChangePasswordModal.vue";
import { ShieldAlert } from "lucide-vue-next";
import type { AccountDefinition } from "~/types/api/account";

definePageMeta({ layout: 'default', middleware: 'auth' })

const router = useRouter();

// Tab configuration
const tabs = [
  { id: "live", label: "Live Account" },
  { id: "demo", label: "Demo Account" },
];

const activeTab = ref("live");

// Use account composable
const {
  liveAccountCards,
  demoAccountCards,
  loading,
  fetchAccounts,
  fetchAccountsIfNeeded,
  getAccountByLogin,
  removeAccount,
} = useAccount();

// Account detail modal
const selectedAccount = ref<AccountDefinition | null>(null);
const selectedIconUrl = ref<string | undefined>();

// Account edit modal
const editAccount = ref<AccountDefinition | null>(null);
const editIconUrl = ref<string | undefined>();

// Account edit success modal
const showEditSuccess = ref(false);

// Account delete modal
const deleteAccountId = ref<string | null>(null);

// Account change password modal
const changePasswordAccount = ref<AccountDefinition | null>(null);
const changePasswordIconUrl = ref<string | undefined>();

const handleSelect = (accountId: string) => {
  const account = getAccountByLogin(accountId);
  if (account) {
    selectedAccount.value = account;
    // Find the icon URL from the card data
    const cards =
      activeTab.value === "live"
        ? liveAccountCards.value
        : demoAccountCards.value;
    selectedIconUrl.value = cards.find(
      (c) => c.accountId === accountId,
    )?.iconUrl;
  }
};

// Profile & KYC check
const { isKycApproved, personalDetails, initProfile: initProfileData } = useProfile();
const showKycPopup = ref(false);
const ownerName = computed(() => {
  const first = personalDetails.value.firstName;
  const last = personalDetails.value.lastName;
  return first || last ? `${first} ${last}`.trim() : "";
});

// Fetch accounts + KYC check on mount
onMounted(async () => {
  await Promise.allSettled([
    fetchAccountsIfNeeded(),
    initProfileData(),
  ]);
  if (!isKycApproved.value) {
    showKycPopup.value = true;
  }
});

// Action handlers
const handleDeposit = (accountId: string) => {
  router.push(`/funds/deposit/?loginSid=${accountId}`)
}

const handleWithdraw = (accountId: string) => {
  router.push(`/funds/withdraw/?loginSid=${accountId}`)
}

const handleTransfer = (accountId: string) => {
  router.push(`/funds/transfer/?loginSid=${accountId}`)
}

const handleEdit = (accountId: string) => {
  const account = getAccountByLogin(accountId)
  if (account) {
    editAccount.value = account
    const cards = activeTab.value === 'live' ? liveAccountCards.value : demoAccountCards.value
    editIconUrl.value = cards.find((c) => c.accountId === accountId)?.iconUrl
  }
}

const handleEditSaved = async () => {
  editAccount.value = null
  showEditSuccess.value = true
  await fetchAccounts()
}

const handleDelete = (accountId: string) => {
  deleteAccountId.value = accountId
}

const handleDeleteConfirmed = () => {
  if (deleteAccountId.value) {
    removeAccount(deleteAccountId.value)
  }
  deleteAccountId.value = null
}

const handleChangePassword = (accountId: string) => {
  const account = getAccountByLogin(accountId)
  if (account) {
    changePasswordAccount.value = account
    const cards = activeTab.value === 'live' ? liveAccountCards.value : demoAccountCards.value
    changePasswordIconUrl.value = cards.find((c) => c.accountId === accountId)?.iconUrl
  }
}

const handlePasswordChanged = async () => {
  changePasswordAccount.value = null
  showEditSuccess.value = true
}
</script>

<template>
  <div
    class="w-full min-h-[calc(100vh-64px)] overflow-hidden bg-gradient-to-b from-[#161616] to-[#05191D]"
  >
    <PageHeader
      v-model:active-tab="activeTab"
      title="Account Summary"
      subtitle="Unlock your trading potential with Connext"
      :breadcrumbs="[
        { label: 'Home', to: '/' },
        { label: 'Account', to: '/account/summary' },
        { label: 'Account Summary' },
      ]"
      :tabs="tabs"
    >
      <template #tab-action>
        <NuxtLink
          :to="
            activeTab === 'live' ? '/account/open-live' : '/account/open-demo'
          "
          class="hidden md:inline-flex h-10 items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end px-4 text-sm font-semibold text-white transition-all hover:brightness-110"
        >
          {{
            activeTab === "live" ? "Create Live Account" : "Create Demo Account"
          }}
        </NuxtLink>
      </template>
    </PageHeader>

    <!-- Account Cards -->
    <div class="w-full lg:overflow-x-auto lg:scrollbar-horizontal">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-3 px-3 md:px-6 pb-24 md:pb-10 pt-4 md:pt-6 lg:min-w-[1000px]">
        <!-- Loading State -->
        <template v-if="loading">
          <div class="flex items-center justify-center py-12">
            <div class="text-white/60">Loading accounts...</div>
          </div>
        </template>

        <!-- Live Accounts -->
        <template v-else-if="activeTab === 'live'">
          <template v-if="liveAccountCards.length > 0">
            <AccountCard
              v-for="account in liveAccountCards"
              :key="account.accountId"
              v-bind="account"
              :owner-name="account.accountName || ownerName"
              @select="handleSelect"
              @deposit="handleDeposit"
              @withdraw="handleWithdraw"
              @transfer="handleTransfer"
              @edit="handleEdit"
              @delete="handleDelete"
            />
          </template>
          <div v-else class="flex items-center justify-center py-12">
            <div class="text-white/60">No live accounts found</div>
          </div>
        </template>

        <!-- Demo Accounts -->
        <template v-else-if="activeTab === 'demo'">
          <template v-if="demoAccountCards.length > 0">
            <AccountCard
              v-for="account in demoAccountCards"
              :key="account.accountId"
              v-bind="account"
              :owner-name="account.accountName || ownerName"
              :is-demo-account="true"
              @select="handleSelect"
              @edit="handleEdit"
              @delete="handleDelete"
            />
          </template>
          <div v-else class="flex items-center justify-center py-12">
            <div class="text-white/60">No demo accounts found</div>
          </div>
        </template>
      </div>
    </div>
    <!-- Account Detail Modal -->
    <AccountDetailModal
      v-if="selectedAccount"
      :account="selectedAccount"
      :icon-url="selectedIconUrl"
      :is-demo-account="activeTab === 'demo'"
      @close="selectedAccount = null"
    />

    <!-- Account Edit Modal -->
    <AccountEditModal
      v-if="editAccount"
      :account="editAccount"
      :icon-url="editIconUrl"
      @close="editAccount = null"
      @saved="handleEditSaved"
    />

    <!-- Account Edit Success Modal -->
    <AccountEditSuccessModal
      v-if="showEditSuccess"
      @close="showEditSuccess = false"
    />

    <!-- Account Delete Modal -->
    <AccountDeleteModal
      v-if="deleteAccountId"
      :account-id="deleteAccountId"
      @close="deleteAccountId = null"
      @confirmed="handleDeleteConfirmed"
    />

    <!-- Account Change Password Modal -->
    <AccountChangePasswordModal
      v-if="changePasswordAccount"
      :account="changePasswordAccount"
      :icon-url="changePasswordIconUrl"
      @close="changePasswordAccount = null"
      @saved="handlePasswordChanged"
    />

    <!-- Mobile Bottom CTA -->
    <div class="fixed bottom-0 left-0 right-0 z-40 px-4 pb-5 pt-3 bg-gradient-to-t from-cnx-dark via-cnx-dark/95 to-transparent md:hidden">
      <NuxtLink
        :to="activeTab === 'live' ? '/account/open-live' : '/account/open-demo'"
        class="flex h-12 w-full items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110"
      >
        {{ activeTab === 'live' ? 'Create Live Account' : 'Create Demo Account' }}
      </NuxtLink>
    </div>

    <!-- KYC Verification Required Popup -->
    <Teleport to="body">
      <div
        v-if="showKycPopup"
        class="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm"
      >
        <div class="mx-4 flex w-full max-w-[420px] flex-col items-center gap-6 rounded-2xl bg-gradient-to-b from-[#0d2a2e] to-[#071a1e] p-8 text-center">
          <div class="flex size-16 items-center justify-center rounded-full bg-cnx-warning/10">
            <ShieldAlert class="size-8 text-cnx-warning" />
          </div>
          <div class="flex flex-col gap-2">
            <h3 class="text-lg font-bold text-white">Verification Required</h3>
            <p class="text-sm leading-relaxed text-white/60">
              Please complete your identity verification (KYC) before accessing your accounts.
            </p>
          </div>
          <NuxtLink
            to="/profile/sumsub-verification"
            class="flex h-12 w-full items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110"
          >
            Verify Now
          </NuxtLink>
        </div>
      </div>
    </Teleport>
  </div>
</template>
