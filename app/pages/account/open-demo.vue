<script setup lang="ts">
import { Check } from "lucide-vue-next";
import { PageHeader } from "~/components/ui/page-header";

const showSuccess = ref(false);
const { t } = useI18n()
import type {
  AccountTypeDefinition,
  CreateAccountRequest,
} from "~/types/api/account";
import { API_BASE } from "~/constants/api";

definePageMeta({ middleware: "auth" });

// ============================================
// State
// ============================================

const step = ref(1);
const loading = ref(false);
const submitting = ref(false);
const error = ref<string | null>(null);

// Account types from API
const accountTypes = ref<AccountTypeDefinition[]>([]);

// Form data
const form = reactive({
  name: "",
  typeId: "",
  leverage: "",
  currency: "",
  initialBalance: "",
});

// ============================================
// Fetch account types
// ============================================

const { authFetch } = useAuthFetch();
const { user: profileUser, fetchProfile } = useProfile();

const fetchAccountTypes = async () => {
  loading.value = true;
  try {
    const response = await authFetch<AccountTypeDefinition[]>(
      `${API_BASE}/accounts/types`,
    );
    // Filter to demo account types only
    accountTypes.value = response.filter((t) => t.category === "demo");
  } catch {
    // Mock data fallback for development
    accountTypes.value = [
      {
        id: 10,
        title: "Demo Standard",
        category: "demo",
        server: "MT5-Demo",
        platform: "mt5",
        currency: "USD",
        defaultLeverage: 200,
        minDeposit: 0,
        maxLeverage: 2000,
        description: null,
      },
      {
        id: 11,
        title: "Demo ECN",
        category: "demo",
        server: "MT5-Demo",
        platform: "mt5",
        currency: "USD",
        defaultLeverage: 100,
        minDeposit: 0,
        maxLeverage: 1000,
        description: null,
      },
    ];
  } finally {
    loading.value = false;
  }
};

onMounted(async () => {
  fetchAccountTypes();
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

const initialBalanceOptions = [1000, 3000, 5000, 10000, 25000, 50000, 100000];

const selectedTypeName = computed(() => selectedType.value?.title || "");
const selectedLeverageLabel = computed(() =>
  form.leverage ? `1:${form.leverage}` : "",
);
const selectedCurrencyLabel = computed(() => form.currency);
const selectedInitialBalanceLabel = computed(() =>
  form.initialBalance ? `$${Number(form.initialBalance).toLocaleString()}` : "",
);

const isStep1Valid = computed(
  () =>
    form.name.trim() !== "" &&
    form.typeId !== "" &&
    form.leverage !== "" &&
    form.currency !== "" &&
    form.initialBalance !== "",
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

const computedGroup = ref('');
const validatingGroup = ref(false);

const goToReview = async () => {
  if (!isStep1Valid.value) return;
  validatingGroup.value = true;
  error.value = null;
  try {
    const res = await $fetch<{ success: boolean; group: string }>('/api/mt5/account/update-group', {
      method: 'POST',
      body: {
        typeTitle: selectedType.value?.title,
        leverage: Number(form.leverage),
        currency: form.currency,
        category: 'demo',
      },
    });
    if (res.success) {
      computedGroup.value = res.group;
    }
  } catch {
    // update-group failed — skip and continue to create
  } finally {
    validatingGroup.value = false;
  }
  step.value = 2;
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
      initialBalance: form.initialBalance,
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
            category: 'demo',
            connectionId: '2',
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
            body: { login: Number(res.login), name: form.name, connectionId: '2' },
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
    console.error("[open-demo] POST error:", JSON.stringify(e?.data, null, 2));
    error.value = t('common.genericError');
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <div
    class="flex min-h-[calc(100vh-64px)] flex-col bg-gradient-to-b from-cnx-page-bg-start to-cnx-page-bg-end"
  >
    <PageHeader
      :title="t('account.openDemo.title')"
      :subtitle="t('account.subtitle')"
      :breadcrumbs="[
        { label: t('account.breadcrumb.home'), to: '/' },
        { label: t('account.breadcrumb.account'), to: '/account/summary' },
        { label: t('account.openDemo.title') },
      ]"
    />

    <!-- Content -->
    <div class="flex flex-1 flex-col items-center gap-6 px-3 md:px-6 pb-10 pt-4 md:pt-6">
      <!-- Progress Steps -->
      <div class="relative flex w-[764px] max-w-full">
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
              {{ t('account.openDemo.step1Title') }}
            </p>
            <p
              class="mt-0.5 hidden text-sm transition-colors md:block"
              :class="
                step >= 1 ? 'text-cnx-primary-light/70' : 'text-[#666F82]/70'
              "
            >
              {{ t('account.openDemo.step1Desc') }}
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
              {{ t('account.openDemo.step2Title') }}
            </p>
            <p
              class="mt-0.5 hidden text-sm transition-colors md:block"
              :class="
                step >= 2 ? 'text-cnx-primary-light/70' : 'text-[#666F82]/70'
              "
            >
              {{ t('account.openDemo.step2Desc') }}
            </p>
          </div>
        </div>
      </div>

      <!-- Error message -->
      <div
        v-if="error"
        class="w-full max-w-[762px] rounded-xl border border-cnx-error/30 bg-cnx-error/10 px-4 py-3 text-sm text-cnx-error"
      >
        {{ error }}
      </div>

      <!-- Step 1: Form -->
      <div
        v-if="step === 1"
        class="w-full max-w-[762px] md:rounded-3xl md:border md:border-cnx-card-border md:bg-[rgba(0,71,80,0.2)]"
      >
        <div class="flex flex-col gap-4 md:gap-6 px-0 py-4 md:p-6">
          <!-- Account Name -->
          <div class="flex flex-col gap-1">
            <label class="text-sm text-white">{{ t('account.form.accountName') }}</label>
            <GradientInput
              v-model="form.name"
              :placeholder="t('account.form.accountNamePlaceholder')"
            />
          </div>

          <!-- Account Type -->
          <div class="flex flex-col gap-1">
            <label class="text-sm text-white">{{ t('account.form.accountType') }}</label>
            <GradientSelect
              v-model="form.typeId"
              :placeholder="t('account.form.accountTypePlaceholder')"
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
          <div class="flex flex-row gap-4 md:gap-6">
            <!-- Leverage -->
            <div class="flex flex-1 flex-col gap-1">
              <label class="text-sm text-white">{{ t('account.form.leverage') }}</label>
              <GradientSelect
                v-model="form.leverage"
                :placeholder="t('account.form.leveragePlaceholder')"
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
            <div class="flex flex-1 flex-col gap-1">
              <label class="text-sm text-white">{{ t('account.form.currency') }}</label>
              <GradientSelect
                v-model="form.currency"
                :placeholder="t('account.form.currencyPlaceholder')"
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

          <!-- Initial Balance -->
          <div class="flex flex-col gap-1">
            <label class="text-sm text-white">{{ t('account.form.initialBalance') }}</label>
            <GradientSelect
              v-model="form.initialBalance"
              :placeholder="t('account.form.initialBalancePlaceholder')"
            >
              <option
                v-for="bal in initialBalanceOptions"
                :key="bal"
                :value="String(bal)"
                class="bg-cnx-dark text-white"
              >
                ${{ bal.toLocaleString() }}
              </option>
            </GradientSelect>
          </div>
        </div>

        <!-- Continue button (desktop: inside card) -->
        <div class="hidden md:flex justify-end border-t border-cnx-card-border p-6">
          <button
            :disabled="!isStep1Valid || validatingGroup"
            class="flex h-10 w-[220px] items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100"
            @click="goToReview"
          >
            {{ validatingGroup ? t('account.validating') : t('account.continue') }}
          </button>
        </div>
      </div>

      <!-- Continue button (mobile: outside card, pushed to bottom) -->
      <div v-if="step === 1" class="md:hidden mt-auto w-full max-w-[762px]">
        <button
          :disabled="!isStep1Valid || validatingGroup"
          class="flex h-[48px] w-full items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100"
          @click="goToReview"
        >
          {{ validatingGroup ? t('account.validating') : t('account.continue') }}
        </button>
      </div>

      <!-- Step 2: Review & Confirmation -->
      <div
        v-else-if="step === 2"
        class="w-full max-w-[762px] md:rounded-3xl md:border md:border-cnx-card-border md:bg-[rgba(0,71,80,0.2)]"
      >
        <!-- Review details -->
        <div class="flex flex-col gap-4 md:gap-6 px-0 py-4 md:p-6">
          <div>
            <div class="text-sm text-[#9FA6B4]">{{ t('account.form.accountName') }}</div>
            <div class="text-sm font-medium text-white">{{ form.name }}</div>
          </div>
          <div class="flex gap-6">
            <div class="flex-1">
              <div class="text-sm text-[#9FA6B4]">{{ t('account.form.accountType') }}</div>
              <div class="text-sm font-medium text-white">
                {{ selectedTypeName }}
              </div>
            </div>
            <div class="flex-1">
              <div class="text-sm text-[#9FA6B4]">{{ t('account.form.leverage') }}</div>
              <div class="text-sm font-medium text-white">
                {{ selectedLeverageLabel }}
              </div>
            </div>
          </div>
          <div class="flex gap-6">
            <div class="flex-1">
              <div class="text-sm text-[#9FA6B4]">{{ t('account.form.currency') }}</div>
              <div class="text-sm font-medium text-white">
                {{ selectedCurrencyLabel }}
              </div>
            </div>
            <div class="flex-1">
              <div class="text-sm text-[#9FA6B4]">{{ t('account.form.initialBalance') }}</div>
              <div class="text-sm font-medium text-white">
                {{ selectedInitialBalanceLabel }}
              </div>
            </div>
          </div>
        </div>

        <!-- Back & Create buttons (desktop: inside card) -->
        <div
          class="hidden md:flex md:flex-row md:gap-0 md:items-center md:justify-between border-t border-cnx-card-border p-6"
        >
          <button
            class="flex h-10 w-[220px] items-center justify-center rounded-xl border border-cnx-primary-light text-sm font-semibold text-white transition-colors hover:bg-white/5"
            :disabled="submitting"
            @click="goBack"
          >
            {{ t('account.back') }}
          </button>
          <button
            class="flex h-10 w-[220px] items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-60"
            :disabled="submitting"
            @click="createAccount"
          >
            {{ submitting ? t('account.creating') : t('account.button.create') }}
          </button>
        </div>
      </div>

      <!-- Back & Create buttons (mobile: outside card, pushed to bottom) -->
      <div v-if="step === 2" class="md:hidden mt-auto flex w-full max-w-[762px] flex-col-reverse gap-3">
        <button
          class="flex h-[48px] w-full items-center justify-center rounded-xl border border-cnx-primary-light text-sm font-semibold text-white transition-colors hover:bg-white/5"
          :disabled="submitting"
          @click="goBack"
        >
          {{ t('account.back') }}
        </button>
        <button
          class="flex h-[48px] w-full items-center justify-center rounded-xl bg-gradient-to-b from-cnx-login-btn-start to-cnx-login-btn-end text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-60"
          :disabled="submitting"
          @click="createAccount"
        >
          {{ submitting ? t('account.creating') : t('account.button.create') }}
        </button>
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
          {{ t('account.openDemo.successTitle') }}
        </h2>

        <!-- Subtitle -->
        <p class="text-sm text-cnx-gray-light text-center leading-relaxed">
          {{ t('account.openDemo.successMessage') }}
        </p>

        <!-- Button -->
        <button
          class="w-full h-11 rounded-xl bg-cnx-teal text-sm font-semibold text-white hover:brightness-110 transition-all"
          @click="navigateTo('/account/summary')"
        >
          {{ t('account.openDemo.goToSummary') }}
        </button>
      </div>
    </div>
  </Teleport>
</template>
