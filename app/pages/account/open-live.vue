<script setup lang="ts">
import { Check, ShieldAlert } from "lucide-vue-next";
import { PageHeader } from "~/components/ui/page-header";
import type {
  AccountTypeDefinition,
  CreateAccountRequest,
} from "~/types/api/account";
import { API_BASE } from "~/constants/api";

const showSuccess = ref(false);

definePageMeta({ middleware: "auth" });

// ============================================
// State
// ============================================

const step = ref(1);
const loading = ref(false);
const submitting = ref(false);
const error = ref<string | null>(null);
const computedGroup = ref<string | null>(null);
const groupValidating = ref(false);

// Account types from API
const accountTypes = ref<AccountTypeDefinition[]>([]);

// Form data
const form = reactive({
  name: "",
  typeId: "",
  leverage: "",
  currency: "",
});

// ============================================
// Fetch account types
// ============================================

const { authFetch } = useAuthFetch();
const { user: profileUser, isKycApproved, fetchProfile, initProfile: initProfileData } = useProfile();
const showKycPopup = ref(false);

const fetchAccountTypes = async () => {
  loading.value = true;
  try {
    const response = await authFetch<AccountTypeDefinition[]>(
      `${API_BASE}/accounts/types`,
    );
    // Filter to live account types only
    accountTypes.value = response.filter((t) => t.category === "live");
  } catch {
    // Mock data fallback for development
    accountTypes.value = [
      {
        id: 1,
        title: "Standard",
        category: "live",
        server: "MT5-Live",
        platform: "mt5",
        currency: "USD",
        defaultLeverage: 200,
        minDeposit: 100,
        maxLeverage: 2000,
        description: null,
      },
      {
        id: 2,
        title: "ECN",
        category: "live",
        server: "MT5-Live",
        platform: "mt5",
        currency: "USD",
        defaultLeverage: 100,
        minDeposit: 500,
        maxLeverage: 1000,
        description: null,
      },
      {
        id: 3,
        title: "Pro",
        category: "live",
        server: "MT5-Live",
        platform: "mt5",
        currency: "USD",
        defaultLeverage: 500,
        minDeposit: 1000,
        maxLeverage: 2000,
        description: null,
      },
    ];
  } finally {
    loading.value = false;
  }
};

onMounted(async () => {
  await Promise.allSettled([
    fetchAccountTypes(),
    initProfileData(),
  ]);
  // KYC check
  if (!isKycApproved.value) {
    showKycPopup.value = true;
  }
});

// ============================================
// Computed
// ============================================

const selectedType = computed(() =>
  accountTypes.value.find((t) => String(t.id) === form.typeId),
);

const leverageOptions = computed(() => {
  const type = selectedType.value;
  if (type?.leverages && type.leverages.length > 0) {
    return type.leverages;
  }
  const max = type?.maxLeverage || 2000;
  const options = [1, 10, 25, 50, 100, 200, 300, 400, 500, 1000, 2000];
  return options.filter((l) => l <= max);
});

const currencyMap: Record<string, string[]> = {
  "micro": ["USC"],
  "no swap": ["USD"],
  "standard": ["USD"],
  "ultra": ["USD"],
};

const currencyOptions = computed(() => {
  const typeName = selectedType.value?.title?.toLowerCase() || "";
  return currencyMap[typeName] ?? ["USD"];
});

const selectedTypeName = computed(() => selectedType.value?.title || "");
const selectedLeverageLabel = computed(() =>
  form.leverage ? `1:${form.leverage}` : "",
);
const selectedCurrencyLabel = computed(() => form.currency);

const isStep1Valid = computed(
  () =>
    form.name.trim() !== "" &&
    form.typeId !== "" &&
    form.leverage !== "" &&
    form.currency !== "",
);

// ============================================
// Actions
// ============================================

// Auto-set leverage & currency when account type changes
watch(
  () => form.typeId,
  () => {
    const type = selectedType.value;
    if (type) {
      form.leverage = String(type.defaultLeverage || "");
      form.currency = currencyOptions.value[0] ?? "";
    } else {
      form.leverage = "";
      form.currency = "";
    }
  },
);

const goToReview = async () => {
  if (!isStep1Valid.value || groupValidating.value) return;
  groupValidating.value = true;
  error.value = null;

  try {
    const payload = {
      typeTitle: selectedType.value?.title,
      leverage: Number(form.leverage),
      currency: form.currency,
      category: 'live' as const,
    };
    const res = await $fetch<{ success: boolean; group: string }>('/api/mt5/account/update-group', {
      method: 'POST',
      body: payload,
    });
    if (res.success) {
      computedGroup.value = res.group;
      step.value = 2;
    } else {
      error.value = 'Unable to assign account group. Please try again.';
    }
  } catch (e: any) {
    console.log('[open-live] Validate group error:', e?.data || e?.message || e);
    error.value = e?.data?.message || 'Unable to assign account group. Please try again.';
  } finally {
    groupValidating.value = false;
  }
};

const goBack = () => {
  step.value = 1;
};

const createAccount = async () => {
  if (submitting.value) return;
  submitting.value = true;
  error.value = null;

  try {
    const payload: CreateAccountRequest = {
      typeId: Number(form.typeId),
      leverage: Number(form.leverage),
      currency: form.currency,
    };
    const res = await authFetch<{ login: string; sid: number }>(`${API_BASE}/accounts/new`, {
      method: "POST",
      body: payload,
    });
    if (res?.login) {
      // Update group via MT5 API
      try {
        await $fetch('/api/mt5/account/update-group', {
          method: 'POST',
          body: {
            login: Number(res.login),
            typeTitle: selectedType.value?.title,
            leverage: Number(form.leverage),
            currency: form.currency,
            category: 'live',
          },
        })
      } catch {
        // MT5 update-group failed — continue anyway
      }

      // Update name via MT5 API
      if (form.name) {
        try {
          await $fetch('/api/mt5/account/update-name', {
            method: 'POST',
            body: { login: Number(res.login), name: form.name },
          })
        } catch {
          // MT5 update-name failed — continue anyway
        }
        // Cache name in localStorage for UI display
        localStorage.setItem(`account:name:${res.login}`, form.name);
      }
    }
    clearNuxtState('accounts');
    clearNuxtState('account:loaded');
    showSuccess.value = true;
  } catch (e: any) {
    error.value = e?.data?.message || e?.message || "Failed to create account";
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <div
    class="min-h-[calc(100vh-64px)] overflow-hidden rounded-none bg-gradient-to-b from-[#161616] to-[#05191D] md:rounded-xl"
  >
    <PageHeader
      title="Open Live Account"
      subtitle="Unlock your trading potential with Connext"
      :breadcrumbs="[
        { label: 'Home', to: '/' },
        { label: 'Account', to: '/account/summary' },
        { label: 'Open Live Account' },
      ]"
    />

    <!-- Content -->
    <div class="flex flex-col items-center gap-6 px-3 md:px-6 pb-10 pt-4 md:pt-6">
      <!-- Progress Steps -->
      <div class="relative flex w-[762px] max-w-full">
        <!-- Connector line (behind dots) -->
        <div
          class="pointer-events-none absolute left-[25%] right-[25%] top-[11px] flex h-[2px]"
        >
          <div
            class="flex-1 transition-colors duration-300"
            :class="step > 1 ? 'bg-cnx-primary-light' : 'bg-[#666F82]'"
          />
        </div>

        <!-- Step 1 -->
        <div class="relative z-10 flex flex-1 flex-col items-center">
          <div class="relative flex items-center justify-center">
            <div
              class="flex size-[24px] items-center justify-center rounded-full transition-all duration-300"
              :class="[
                step >= 1 ? 'bg-[#004750]' : 'bg-[#344054]',
                step === 1 ? 'ring-[3px] ring-white/80' : '',
              ]"
            >
              <Check
                v-if="step > 1"
                class="size-3.5 text-white"
                :stroke-width="3"
              />
              <div
                v-else-if="step === 1"
                class="size-[8px] rounded-full bg-white"
              />
              <div v-else class="size-[8px] rounded-full bg-[#666F82]" />
            </div>
          </div>
          <div class="mt-3 w-full text-center">
            <p
              class="text-sm font-semibold transition-colors"
              :class="step >= 1 ? 'text-cnx-primary-light' : 'text-[#666F82]'"
            >
              Select Account Type
            </p>
            <p
              class="mt-0.5 hidden text-sm transition-colors md:block"
              :class="
                step >= 1 ? 'text-cnx-primary-light/70' : 'text-[#666F82]/70'
              "
            >
              Please input account detail
            </p>
          </div>
        </div>

        <!-- Step 2 -->
        <div class="relative z-10 flex flex-1 flex-col items-center">
          <div class="relative flex items-center justify-center">
            <div
              class="flex size-[24px] items-center justify-center rounded-full transition-all duration-300"
              :class="[
                step >= 2 ? 'bg-[#004750]' : 'bg-[#666F82]',
                step === 2 ? 'ring-[3px] ring-white/80' : '',
              ]"
            >
              <Check
                v-if="step > 2"
                class="size-3.5 text-white"
                :stroke-width="3"
              />
              <div
                v-else-if="step === 2"
                class="size-[8px] rounded-full bg-white"
              />
              <div v-else class="size-[8px] rounded-full bg-[#ffffff]" />
            </div>
          </div>
          <div class="mt-3 w-full text-center">
            <p
              class="text-sm font-semibold transition-colors"
              :class="step >= 2 ? 'text-cnx-primary-light' : 'text-[#666F82]'"
            >
              Review & Confirmation
            </p>
            <p
              class="mt-0.5 hidden text-sm transition-colors md:block"
              :class="
                step >= 2 ? 'text-cnx-primary-light/70' : 'text-[#666F82]/70'
              "
            >
              Please review and confirm account detail
            </p>
          </div>
        </div>
      </div>

      <!-- Error message -->
      <div
        v-if="error"
        class="w-full max-w-[762px] rounded-xl bg-cnx-error/10 border border-cnx-error/30 px-4 py-3 text-sm text-cnx-error"
      >
        {{ error }}
      </div>

      <!-- Step 1: Form -->
      <div
        v-if="step === 1"
        class="w-full max-w-[762px] rounded-2xl md:rounded-3xl border border-[#002F35] bg-[rgba(0,71,80,0.2)]"
      >
        <div class="flex flex-col gap-4 md:gap-6 p-4 md:p-6">
          <!-- Account Name -->
          <div class="flex flex-col gap-1">
            <label class="text-sm text-white">Account Name</label>
            <GradientInput
              v-model="form.name"
              placeholder="Input Account Name"
            />
          </div>

          <!-- Account Type -->
          <div class="flex flex-col gap-1">
            <label class="text-sm text-white">Account Type</label>
            <GradientSelect
              v-model="form.typeId"
              placeholder="Select Account Type"
            >
              <option
                v-for="type in accountTypes"
                :key="type.id ?? undefined"
                :value="String(type.id)"
                class="bg-cnx-dark text-white"
              >
                {{ type.title }}
              </option>
            </GradientSelect>
          </div>

          <!-- Leverage & Currency -->
          <div class="flex flex-col md:flex-row gap-4 md:gap-6">
            <!-- Leverage -->
            <div class="flex flex-1 flex-col gap-1">
              <label class="text-sm text-white">Leverage</label>
              <GradientSelect
                v-model="form.leverage"
                placeholder="Select Leverage"
                :disabled="!form.typeId"
              >
                <option
                  v-for="lev in leverageOptions"
                  :key="lev"
                  :value="String(lev)"
                  class="bg-cnx-dark text-white"
                >
                  1:{{ lev }}
                </option>
              </GradientSelect>
            </div>

            <!-- Currency -->
            <div class="flex flex-1 md:flex-none md:w-[420px] flex-col gap-1">
              <label class="text-sm text-white">Currency</label>
              <GradientSelect
                v-model="form.currency"
                placeholder="Select Currency"
                :disabled="!form.typeId"
              >
                <option
                  v-for="cur in currencyOptions"
                  :key="cur"
                  :value="cur"
                  class="bg-cnx-dark text-white"
                >
                  {{ cur }}
                </option>
              </GradientSelect>
            </div>
          </div>
        </div>

        <!-- Continue button -->
        <div class="flex justify-end border-t border-[#002F35] p-4 md:p-6">
          <button
            :disabled="!isStep1Valid || groupValidating"
            class="flex h-10 w-full md:w-[220px] items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100"
            @click="goToReview"
          >
            {{ groupValidating ? 'Validating...' : 'Continue' }}
          </button>
        </div>
      </div>

      <!-- Step 2: Review & Confirmation -->
      <div
        v-else-if="step === 2"
        class="w-full max-w-[762px] rounded-2xl md:rounded-3xl border border-[#002F35] bg-[rgba(0,71,80,0.2)]"
      >
        <!-- Review details -->
        <div class="flex flex-col gap-4 md:gap-6 p-4 md:p-6">
          <div>
            <div class="text-sm text-[#9FA6B4]">Account Name</div>
            <div class="text-sm font-medium text-white">{{ form.name }}</div>
          </div>
          <div>
            <div class="text-sm text-[#9FA6B4]">Account Type</div>
            <div class="text-sm font-medium text-white">
              {{ selectedTypeName }}
            </div>
          </div>
          <div class="flex gap-6">
            <div class="flex-1">
              <div class="text-sm text-[#9FA6B4]">Leverage</div>
              <div class="text-sm font-medium text-white">
                {{ selectedLeverageLabel }}
              </div>
            </div>
            <div class="flex-1">
              <div class="text-sm text-[#9FA6B4]">Currency</div>
              <div class="text-sm font-medium text-white">
                {{ selectedCurrencyLabel }}
              </div>
            </div>
          </div>
        </div>

        <!-- Back & Create buttons -->
        <div
          class="flex gap-3 md:gap-0 items-center justify-between border-t border-[#002F35] p-4 md:p-6"
        >
          <button
            class="flex h-10 flex-1 md:flex-none md:w-[220px] items-center justify-center rounded-xl border border-cnx-primary-light text-sm font-semibold text-white transition-colors hover:bg-white/5"
            :disabled="submitting"
            @click="goBack"
          >
            Back
          </button>
          <button
            class="flex h-10 flex-1 md:flex-none md:w-[220px] items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-60"
            :disabled="submitting"
            @click="createAccount"
          >
            {{ submitting ? "Creating..." : "Create" }}
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Success Modal -->
  <Teleport to="body">
    <div
      v-if="showSuccess"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
    >
      <div class="w-full max-w-full md:max-w-[580px] mx-4 rounded-2xl bg-gradient-to-br from-[#0d2a2e] to-[#071a1e] flex flex-col items-center gap-5 px-6 md:px-12 py-8 md:py-10">
        <!-- Check Icon -->
        <div class="flex size-14 items-center justify-center rounded-full border-2 border-cnx-teal">
          <Check class="size-7 text-cnx-teal" :stroke-width="2.5" />
        </div>

        <!-- Title -->
        <h2 class="text-xl md:text-2xl font-bold text-white tracking-wide text-center uppercase">
          Live Account Has Created
        </h2>

        <!-- Subtitle -->
        <p class="text-sm text-cnx-gray-light text-center leading-relaxed">
          Your new live account has been created.<br />Please see detail in account summary
        </p>

        <!-- Buttons -->
        <div class="flex w-full gap-3 mt-1">
          <button
            class="flex-1 h-11 rounded-xl border border-white/30 text-xs md:text-sm font-semibold text-white whitespace-nowrap hover:bg-white/5 transition-colors"
            @click="navigateTo('/account/summary')"
          >
            Go to Account Summary
          </button>
          <button
            class="flex-1 h-11 rounded-xl bg-cnx-teal text-sm font-semibold text-white hover:brightness-110 transition-all"
            @click="navigateTo('/funds/deposit')"
          >
            Deposit
          </button>
        </div>
      </div>
    </div>
  </Teleport>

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
            Please complete your identity verification (KYC) before creating a live account.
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
</template>
