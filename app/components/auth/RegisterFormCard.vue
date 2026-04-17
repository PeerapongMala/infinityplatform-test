<script setup lang="ts">
import { X, Check } from "lucide-vue-next";
import connextLogoWhite from "~/assets/images/connext-logo-white.png";
import { countries, getDialCode } from "~/data/countries";
import type { RegistrationRequest } from "~/types/api/registration";

const allowedCountries = countries
  .filter((c) => c.entity !== "N/A")
  .map((c) => ({ label: c.nationality, value: c.value }));

interface FormData {
  nationality: string;
  country: string;
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  phone: string;
  phoneCode: string;
  password: string;
  confirmPassword: string;
  affiliateCode: string;
  referralLinkId?: number;
  partnerId?: number;
}

const props = defineProps<{
  modelValue: FormData;
}>();

const emit = defineEmits<{
  next: [];
}>();

const { t } = useI18n();
const { register, sendPin, error: registrationError } = useRegistration();

const form = props.modelValue;

const submitted = ref(false);
const acceptAge = ref(false);
const submitLoading = ref(false);
const submitError = ref("");
const serverErrors = ref<Record<string, string>>({});

// Sync country and dial code when nationality changes
watch(
  () => form.nationality,
  (countryCode) => {
    if (countryCode) {
      form.country = countryCode;
      form.phoneCode = getDialCode(countryCode);
    }
  },
);

// Strip leading zeros from affiliate code
watch(
  () => form.affiliateCode,
  (val) => {
    const stripped = val.replace(/^0+/, '');
    if (stripped !== val) {
      form.affiliateCode = stripped;
    }
  },
);

// Strip non-English-letter characters from name fields and show warning
const nameWarnings = ref<Record<string, string>>({});
let nameWarningTimer: ReturnType<typeof setTimeout> | null = null;

watch(
  () => [form.firstName, form.middleName, form.lastName],
  ([first, middle, last]) => {
    const clean = (v: string | undefined) => (v || '').replace(/[^a-zA-Z\s]/g, '');
    const cleanFirst = clean(first);
    const cleanMiddle = clean(middle);
    const cleanLast = clean(last);
    const warn = (field: string, dirty: boolean) => {
      if (dirty) nameWarnings.value[field] = t('register.nameEnglishOnly');
    };
    warn('firstName', cleanFirst !== first);
    warn('middleName', cleanMiddle !== middle);
    warn('lastName', cleanLast !== last);
    if (cleanFirst !== first) form.firstName = cleanFirst;
    if (cleanMiddle !== middle) form.middleName = cleanMiddle;
    if (cleanLast !== last) form.lastName = cleanLast;

    if (nameWarningTimer) clearTimeout(nameWarningTimer);
    nameWarningTimer = setTimeout(() => {
      nameWarnings.value = {};
    }, 3000);
  },
);

// Password validation rules
const passwordRules = computed(() => [
  {
    label: t("register.rule.minLength"),
    valid: form.password.length >= 8,
    hasInfo: false,
  },
  {
    label: t("register.rule.lowercase"),
    valid: /[a-z]/.test(form.password),
    hasInfo: false,
  },
  {
    label: t("register.rule.uppercase"),
    valid: /[A-Z]/.test(form.password),
    hasInfo: false,
  },
  {
    label: t("register.rule.digit"),
    valid: /\d/.test(form.password),
    hasInfo: false,
  },
  {
    label: t("register.rule.special"),
    valid: /[^a-zA-Z0-9]/.test(form.password),
    hasInfo: true,
  },
]);

// Validation errors (shown after submit) — merges client-side + server field errors
const errors = computed(() => {
  if (!submitted.value) return {};
  return {
    nationality: !form.nationality
      ? t("register.nationalityRequired")
      : serverErrors.value.nationality || "",
    firstName: !form.firstName
      ? t("register.firstNameRequired")
      : serverErrors.value.firstName || "",
    lastName: !form.lastName
      ? t("register.lastNameRequired")
      : serverErrors.value.lastName || "",
    email: !form.email
      ? t("register.emailRequired")
      : !/^[\x20-\x7E]+$/.test(form.email)
        ? t("register.emailEnglishOnly")
        : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
          ? t("register.emailInvalid")
          : serverErrors.value.email || "",
    phone: !form.phone
      ? t("register.phoneRequired")
      : !/^\d+$/.test(form.phone)
        ? t("register.phoneDigitsOnly")
        : form.phone.length < 7 || form.phone.length > 15
          ? t("register.phoneLength")
          : serverErrors.value.phone || "",
    password: !form.password
      ? t("register.passwordRequired")
      : serverErrors.value.password || "",
    confirmPassword: !form.confirmPassword
      ? t("register.confirmPasswordRequired")
      : form.confirmPassword !== form.password
        ? t("register.passwordMismatch")
        : "",
  };
});

async function handleSubmit() {
  submitted.value = true;
  submitError.value = "";
  serverErrors.value = {};

  const hasErrors = Object.values(errors.value).some((e) => e);
  const allPasswordRulesPass = passwordRules.value.every((r) => r.valid);
  if (hasErrors || !allPasswordRulesPass) return;

  submitLoading.value = true;

  try {
    const selectedCountry = countries.find(c => c.value === form.nationality);

    const payload: RegistrationRequest = {
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      password: {
        first: form.password,
        second: form.confirmPassword,
      },
      country: form.country,
      phone: form.phoneCode + form.phone,
      birthDate: "2000-01-01",
      city: "N/A",
      corporate: false,
      clientType: "Individual",
      nationality: selectedCountry?.nationality || form.nationality,
    };

    if (form.middleName) {
      payload.middleName = form.middleName;
    }
    if (form.referralLinkId) {
      payload.referralLinkId = form.referralLinkId;
    }
    if (form.partnerId) {
      payload.partnerId = form.partnerId;
    }

    await register(payload);

    try {
      await sendPin();
    } catch (e) {
      // sendPin failed — PIN may have been sent automatically
    }
    emit("next");
  } catch (err: any) {
    const data = err?.data;

    // Parse Symfony field errors: { errors: { children: { email: { errors: ["..."] } } } }
    const children = data?.errors?.children;
    if (children && typeof children === "object") {
      const parsed: Record<string, string> = {};
      for (const [field, value] of Object.entries(children)) {
        if (
          value &&
          typeof value === "object" &&
          !Array.isArray(value) &&
          Array.isArray((value as any).errors) &&
          (value as any).errors.length
        ) {
          parsed[field] = (value as any).errors[0];
        }
      }
      if (Object.keys(parsed).length > 0) {
        serverErrors.value = parsed;
        return;
      }
    }

    // Fallback: generic error box
    submitError.value =
      registrationError.value ||
      data?.message ||
      err?.message ||
      t("register.registerError");
  } finally {
    submitLoading.value = false;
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
    <h1
      class="font-semibold text-base sm:text-2xl text-white mb-6 leading-6 sm:leading-7"
    >
      {{ t("register.heading") }}
    </h1>

    <!-- Form -->
    <form class="flex flex-col gap-4 sm:gap-6" @submit.prevent="handleSubmit">
      <!-- Nationality -->
      <AuthSelect
        v-model="form.nationality"
        :label="t('register.nationality')"
        :placeholder="t('register.nationalityPlaceholder')"
        :options="allowedCountries"
        :error="errors.nationality"
      />

      <!-- First Name / Middle Name / Last Name -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <AuthInput
          v-model="form.firstName"
          :label="t('register.firstName')"
          :placeholder="t('register.firstNamePlaceholder')"
          :error="errors.firstName || nameWarnings.firstName"
        />
        <AuthInput
          v-model="form.middleName"
          :label="t('register.middleName')"
          :placeholder="t('register.middleNamePlaceholder')"
          :error="nameWarnings.middleName"
          :optional="true"
        />
        <AuthInput
          v-model="form.lastName"
          :label="t('register.lastName')"
          :placeholder="t('register.lastNamePlaceholder')"
          :error="errors.lastName || nameWarnings.lastName"
        />
      </div>

      <!-- Email -->
      <AuthInput
        v-model="form.email"
        :label="t('register.email')"
        type="email"
        :placeholder="t('register.emailPlaceholder')"
        :error="errors.email"
      />

      <!-- Phone -->
      <AuthPhoneInput
        v-model="form.phone"
        v-model:dial-code="form.phoneCode"
        :label="t('register.phone')"
        :placeholder="t('register.phonePlaceholder')"
        :error="errors.phone"
      />

      <!-- Password / Confirm Password + Rules -->
      <div class="flex flex-col gap-2">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <AuthInput
            v-model="form.password"
            :label="t('register.password')"
            type="password"
            :placeholder="t('register.passwordPlaceholder')"
            :error="errors.password"
          />
          <AuthInput
            v-model="form.confirmPassword"
            :label="t('register.confirmPassword')"
            type="password"
            :placeholder="t('register.confirmPasswordPlaceholder')"
            :error="errors.confirmPassword"
          />
        </div>

        <!-- Password Rules -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div v-if="form.password || submitted" class="flex flex-col gap-1">
            <div
              v-for="(rule, index) in passwordRules"
              :key="index"
              class="flex items-center gap-1"
            >
              <Check
                v-if="rule.valid"
                :size="16"
                class="text-cnx-teal shrink-0"
              />
              <X v-else :size="16" class="text-[#ff4e45] shrink-0" />
              <span
                class="text-[10px] leading-[14px]"
                :class="rule.valid ? 'text-cnx-teal' : 'text-[#ff4e45]'"
              >
                {{ rule.label }}
              </span>
              <div v-if="rule.hasInfo" class="relative group">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  class="cursor-pointer"
                >
                  <g clip-path="url(#clip-info)">
                    <path
                      d="M1.5 6C1.5 6.59095 1.6164 7.17611 1.84254 7.72208C2.06869 8.26804 2.40016 8.76412 2.81802 9.18198C3.23588 9.59984 3.73196 9.93131 4.27792 10.1575C4.82389 10.3836 5.40905 10.5 6 10.5C6.59095 10.5 7.17611 10.3836 7.72208 10.1575C8.26804 9.93131 8.76412 9.59984 9.18198 9.18198C9.59984 8.76412 9.93131 8.26804 10.1575 7.72208C10.3836 7.17611 10.5 6.59095 10.5 6C10.5 4.80653 10.0259 3.66193 9.18198 2.81802C8.33807 1.97411 7.19347 1.5 6 1.5C4.80653 1.5 3.66193 1.97411 2.81802 2.81802C1.97411 3.66193 1.5 4.80653 1.5 6Z"
                      stroke="#C7C7C7"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <path
                      d="M6 4.5H6.005"
                      stroke="#C7C7C7"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <path
                      d="M5.5 6H6V8H6.5"
                      stroke="#C7C7C7"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </g>
                  <defs>
                    <clipPath id="clip-info">
                      <rect width="12" height="12" fill="white" />
                    </clipPath>
                  </defs>
                </svg>
                <div
                  class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block w-max max-w-[200px] rounded-lg bg-[#0a2e33] border border-white/10 px-3 py-2 text-[10px] leading-[14px] text-white shadow-lg z-10"
                >
                  {{ t("register.specialCharsHint") }}
                  <div
                    class="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#0a2e33]"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Affiliate Partner Code -->
      <AuthInput
        v-model="form.affiliateCode"
        :label="t('register.affiliateCode')"
        :placeholder="t('register.affiliateCodePlaceholder')"
        :optional="true"
        :disabled="!!form.referralLinkId || !!form.partnerId"
      />

      <!-- Age Confirmation -->
      <div class="flex gap-3">
        <Checkbox
          v-model="acceptAge"
          class="size-5 shrink-0 rounded-[6px] border-cnx-primary-light data-[state=checked]:bg-cnx-primary-light data-[state=checked]:border-cnx-primary-light data-[state=checked]:text-cnx-primary-dark"
        />
        <span class="text-sm text-white leading-[18px]">{{
          t("register.ageConfirm")
        }}</span>
      </div>

      <!-- Error Message (non-field errors) -->
      <div
        v-if="submitError"
        class="p-3 rounded-lg bg-red-500/20 border border-red-500/40 text-red-200 text-sm"
      >
        {{ submitError }}
      </div>

      <!-- Continue Button -->
      <button
        type="submit"
        class="w-full h-12 rounded-[14px] bg-gradient-to-b from-cnx-primary-dark to-cnx-teal text-white font-semibold text-base transition-opacity flex items-center justify-center"
        :class="
          !acceptAge
            ? 'opacity-40 cursor-not-allowed'
            : submitLoading
              ? 'cursor-wait'
              : 'hover:opacity-90'
        "
        :disabled="!acceptAge || submitLoading"
      >
        <div
          v-if="submitLoading"
          class="size-6 rounded-full border-[3px] border-[#195850]/40 border-t-[#35BEAD] animate-spin"
        />
        <span v-else>{{ t("register.continue") }}</span>
      </button>
    </form>

    <!-- Footer -->
    <div class="mt-6">
      <div class="flex items-center gap-1 text-sm">
        <span class="text-white">{{ t("register.hasAccount") }}</span>
        <NuxtLink
          to="/login"
          class="text-cnx-primary-light font-semibold underline"
          >{{ t("register.signIn") }}</NuxtLink
        >
      </div>
    </div>
  </div>
</template>
