<script setup lang="ts">
import { Eye, EyeOff, Loader2, Check, X } from "lucide-vue-next";
import { authApi } from "~/services/api/auth";

definePageMeta({
  layout: "auth",
  middleware: "guest",
});

const { t } = useI18n();

// ── Step management (persist across refresh via sessionStorage) ──
const step = ref<"email" | "reset">("email");

// ── Step 1: Email form ──
const email = ref("");
const emailError = ref("");

// Restore state from sessionStorage on mount (so refresh stays on PIN page)
onMounted(() => {
  const savedStep = sessionStorage.getItem('forgotPassword:step');
  const savedEmail = sessionStorage.getItem('forgotPassword:email');
  if (savedStep === 'reset' && savedEmail) {
    step.value = 'reset';
    email.value = savedEmail;
  }
});

// Save state to sessionStorage when step changes
watch(step, (val) => {
  if (val === 'reset') {
    sessionStorage.setItem('forgotPassword:step', 'reset');
    sessionStorage.setItem('forgotPassword:email', email.value);
  } else {
    sessionStorage.removeItem('forgotPassword:step');
    sessionStorage.removeItem('forgotPassword:email');
  }
});
const sendLoading = ref(false);
const formError = ref<string | null>(null);

function validateEmail(): boolean {
  emailError.value = "";
  formError.value = null;
  if (!email.value.trim()) {
    emailError.value = t("forgotPassword.emailRequired");
    return false;
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.value.trim())) {
    emailError.value = t("forgotPassword.emailInvalid");
    return false;
  }
  return true;
}

async function handleSendPin() {
  if (!validateEmail()) return;

  sendLoading.value = true;
  formError.value = null;
  try {
    await authApi.forgotPasswordSend({
      email: email.value.trim(),
      host: window.location.hostname,
    });
    step.value = "reset";
  } catch (e: unknown) {
    const errorData = (e as { data?: { message?: string } })?.data;
    formError.value = errorData?.message || t("forgotPassword.sendError");
  } finally {
    sendLoading.value = false;
  }
}

// ── Step 2: OTP + New Password ──
const otpDigits = ref<string[]>(["", "", "", "", "", ""]);
const otpInputRefs = ref<(HTMLInputElement | null)[]>([]);
const newPassword = ref("");
const confirmPassword = ref("");
const showNewPassword = ref(false);
const showConfirmPassword = ref(false);
const resetLoading = ref(false);
const otpError = ref("");
const newPasswordError = ref("");
const confirmPasswordError = ref("");

// Password validation rules
const passwordRules = computed(() => [
  {
    key: "minLength",
    label: t("forgotPassword.rule.minLength"),
    valid: newPassword.value.length >= 8,
  },
  {
    key: "lowercase",
    label: t("forgotPassword.rule.lowercase"),
    valid: /[a-z]/.test(newPassword.value),
  },
  {
    key: "uppercase",
    label: t("forgotPassword.rule.uppercase"),
    valid: /[A-Z]/.test(newPassword.value),
  },
  {
    key: "digit",
    label: t("forgotPassword.rule.digit"),
    valid: /\d/.test(newPassword.value),
  },
  {
    key: "special",
    label: t("forgotPassword.rule.special"),
    valid: /[!@#$%^&*()\-+=\[\]{}|\\,.;:]/.test(newPassword.value),
    hasInfo: true,
  },
]);

const allRulesValid = computed(() => passwordRules.value.every((r) => r.valid));

// OTP input handling
function onOtpInput(index: number, event: Event) {
  const input = event.target as HTMLInputElement;
  const value = input.value;

  // Only allow digits and English letters
  if (value && !/^[a-zA-Z0-9]$/.test(value)) {
    otpDigits.value[index] = "";
    return;
  }

  otpDigits.value[index] = value;

  // Auto-focus next input
  if (value && index < 5) {
    otpInputRefs.value[index + 1]?.focus();
  }
}

function onOtpKeydown(index: number, event: KeyboardEvent) {
  if (event.key === "Backspace" && !otpDigits.value[index] && index > 0) {
    otpInputRefs.value[index - 1]?.focus();
  }
}

function onOtpPaste(event: ClipboardEvent) {
  event.preventDefault();
  const pastedData = event.clipboardData?.getData("text") || "";
  const digits = pastedData.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6);

  for (let i = 0; i < 6; i++) {
    otpDigits.value[i] = digits[i] || "";
  }

  // Focus last filled or the next empty
  const focusIndex = Math.min(digits.length, 5);
  otpInputRefs.value[focusIndex]?.focus();
}

function setOtpRef(index: number) {
  return (el: any) => {
    otpInputRefs.value[index] = el;
  };
}

const otpCode = computed(() => otpDigits.value.join(""));

// ── Step 2: Reset Password (with PIN verification) ──
function validateReset(): boolean {
  otpError.value = "";
  newPasswordError.value = "";
  confirmPasswordError.value = "";
  formError.value = null;

  let valid = true;

  if (otpCode.value.length !== 6) {
    otpError.value = t("forgotPassword.otpRequired");
    valid = false;
  }

  if (!newPassword.value) {
    newPasswordError.value = t("forgotPassword.newPasswordRequired");
    valid = false;
  } else if (!allRulesValid.value) {
    newPasswordError.value = t("forgotPassword.passwordNotMeetRules");
    valid = false;
  }

  if (!confirmPassword.value) {
    confirmPasswordError.value = t("forgotPassword.confirmPasswordRequired");
    valid = false;
  } else if (newPassword.value !== confirmPassword.value) {
    confirmPasswordError.value = t("forgotPassword.passwordMismatch");
    valid = false;
  }

  return valid;
}

// Success state
const resetSuccess = ref(false);

async function handleResetPassword() {
  if (!validateReset()) return;

  resetLoading.value = true;
  formError.value = null;
  try {
    await authApi.forgotPasswordRestore({
      email: email.value.trim(),
      pin: otpCode.value,
      password: newPassword.value,
    });
    resetSuccess.value = true;
    // Clear saved state — reset complete
    sessionStorage.removeItem('forgotPassword:step');
    sessionStorage.removeItem('forgotPassword:email');
  } catch (e: unknown) {
    const err = e as {
      data?: { message?: string; statusMessage?: string };
      status?: number;
      statusCode?: number;
    };
    const message = err.data?.statusMessage || err.data?.message || "";

    if (
      message.includes("invalid_pin") ||
      message.includes("invalid_pin_or_email")
    ) {
      otpError.value = t("forgotPassword.pinInvalid");
    } else if (message.includes("password")) {
      newPasswordError.value = t("forgotPassword.passwordNotStrongEnough");
    } else {
      formError.value = t("forgotPassword.resetError");
    }
  } finally {
    resetLoading.value = false;
  }
}
</script>

<template>
  <Transition name="fade" mode="out-in">
    <!-- Success Screen -->
    <div
      v-if="resetSuccess"
      key="success"
      class="flex w-full min-h-screen flex-col justify-between bg-cnx-auth-card px-6 py-8 backdrop-blur-[17px] md:min-h-0 md:max-w-[604px] md:justify-start md:gap-[48px] md:rounded-[40px] md:p-[40px] lg:rounded-[48px] lg:p-12"
    >
      <img
        src="~/assets/images/connext-logo.png"
        alt="CONNEXT"
        class="h-6 w-auto self-start md:h-7 lg:h-8"
      />

      <!-- Success content: glass card on mobile, transparent on md+ -->
      <div
        class="rounded-[32px] bg-cnx-auth-card p-6 backdrop-blur-[17px] md:contents"
      >
        <div class="flex flex-col items-center gap-6 py-4">
          <svg
            class="size-12 text-cnx-teal"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="1.5"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div
            class="flex flex-col items-center gap-3 text-center text-white md:gap-6"
          >
            <h1
              class="text-base font-semibold uppercase leading-6 md:text-2xl md:leading-7"
            >
              {{ t("forgotPassword.successTitle") }}
            </h1>
            <p class="whitespace-pre-line text-sm leading-[20px] text-white/80">
              {{ t("forgotPassword.successMessage") }}
            </p>
          </div>
        </div>
      </div>

      <NuxtLink
        to="/login"
        class="relative flex w-full items-center justify-center overflow-hidden rounded-xl px-6 py-3 text-sm font-semibold text-white transition-all hover:brightness-110 md:rounded-[14px] md:py-3.5 md:text-base"
      >
        <img
          src="~/assets/images/login-btn-bg.png"
          alt=""
          class="pointer-events-none absolute inset-0 h-full w-full rounded-xl object-cover md:rounded-[14px]"
        />
        <span class="relative">{{ t("forgotPassword.backToLogin") }}</span>
      </NuxtLink>
    </div>

    <!-- Step 1: Email Input -->
    <div
      v-else-if="step === 'email'"
      key="email"
      class="flex w-full min-h-screen flex-col justify-between px-6 pb-6 pt-8 md:min-h-0 md:max-w-[604px] md:justify-start md:gap-12 md:bg-cnx-auth-card md:backdrop-blur-[17px] md:rounded-[40px] md:p-[40px] lg:rounded-[48px] lg:p-12"
    >
      <!-- Header: Logo + Language -->
      <div class="flex items-center justify-between">
        <img
          src="~/assets/images/connext-logo.png"
          alt="CONNEXT"
          class="h-6 w-auto md:h-7 lg:h-8"
        />
        <AuthLanguageSelector />
      </div>

      <!-- Content: Glass card on mobile, transparent on md+ -->
      <div
        class="w-full rounded-[32px] border border-white/10 bg-[rgba(0,71,80,0.2)] px-6 py-12 backdrop-blur-[17px] md:border-none md:bg-transparent md:backdrop-blur-none md:rounded-none md:px-0 md:py-12"
      >
        <div class="flex w-full flex-col items-center gap-6">
          <h1 class="text-base font-semibold uppercase text-white md:text-2xl">
            {{ t("forgotPassword.heading") }}
          </h1>
          <p
            class="text-center text-xs leading-[16px] text-white md:text-sm md:leading-[18px]"
          >
            {{ t("forgotPassword.description") }}
          </p>
          <div class="flex w-full flex-col gap-1">
            <GradientInput
              v-model="email"
              type="email"
              highlight-when-filled
              :placeholder="t('forgotPassword.emailPlaceholder')"
              class="h-[38px]"
            />
            <span v-if="emailError" class="text-xs text-cnx-error">{{
              emailError
            }}</span>
          </div>
        </div>
        <!-- Error message -->
        <div
          v-if="formError"
          class="mt-4 w-full rounded-xl border border-cnx-error/30 bg-cnx-error/10 px-4 py-3 text-sm text-cnx-error"
        >
          {{ formError }}
        </div>
      </div>

      <!-- Buttons: Continue + Back -->
      <form
        class="flex w-full flex-col gap-4 md:flex-row"
        novalidate
        @submit.prevent="handleSendPin"
      >
        <NuxtLink
          to="/login"
          class="order-2 flex h-12 items-center justify-center rounded-[14px] border border-cnx-primary-light px-6 text-base font-semibold text-white transition-colors hover:bg-cnx-primary-light/10 md:order-1 md:flex-1"
        >
          {{ t("forgotPassword.back") }}
        </NuxtLink>
        <button
          type="submit"
          :disabled="sendLoading"
          class="order-1 relative flex h-12 items-center justify-center overflow-hidden rounded-[14px] px-6 text-base font-semibold text-white transition-all hover:brightness-110 disabled:cursor-not-allowed md:order-2 md:flex-1"
          :class="!email.trim() ? 'opacity-40' : ''"
        >
          <img
            src="~/assets/images/login-btn-bg.png"
            alt=""
            class="pointer-events-none absolute inset-0 h-full w-full rounded-[14px] object-cover"
          />
          <Loader2 v-if="sendLoading" class="relative size-5 animate-spin" />
          <span v-else class="relative">{{
            t("forgotPassword.continue")
          }}</span>
        </button>
      </form>
    </div>

    <!-- Step 2: Reset Password (OTP + New Password) -->
    <div
      v-else
      key="reset"
      class="flex w-full min-h-screen flex-col justify-between gap-6 px-6 pb-6 pt-8 md:min-h-0 md:max-w-[604px] md:justify-start md:gap-12 md:bg-cnx-auth-card md:backdrop-blur-[17px] md:rounded-[40px] md:p-[40px] lg:rounded-[48px] lg:p-12"
    >
      <!-- Header: Logo + Language -->
      <div class="flex items-center justify-between">
        <img
          src="~/assets/images/connext-logo.png"
          alt="CONNEXT"
          class="h-6 w-auto md:h-7 lg:h-8"
        />
        <AuthLanguageSelector />
      </div>

      <!-- Content: Glass card on mobile, transparent on md+ -->
      <div
        class="w-full rounded-[32px] border border-white/10 bg-[rgba(0,71,80,0.2)] px-6 py-12 backdrop-blur-[17px] md:border-none md:bg-transparent md:backdrop-blur-none md:rounded-none md:px-0 md:py-0"
      >
        <div class="flex flex-col gap-12">
          <!-- Heading + OTP Section -->
          <div class="flex flex-col items-center gap-6">
            <h1
              class="text-base font-semibold uppercase text-white md:text-2xl"
            >
              {{ t("forgotPassword.resetHeading") }}
            </h1>
            <p
              class="text-center text-xs leading-[16px] text-white md:text-sm md:leading-[18px]"
            >
              {{ t("forgotPassword.resetDescription", { email: email }) }}
            </p>

            <!-- OTP Inputs (64px boxes) -->
            <div class="flex flex-col gap-1.5">
              <div class="flex gap-2 md:gap-4">
                <input
                  v-for="(_, index) in 6"
                  :key="index"
                  :ref="setOtpRef(index)"
                  v-model="otpDigits[index]"
                  type="text"
                  inputmode="text"
                  maxlength="1"
                  class="size-11 md:size-16 rounded-xl md:rounded-[14px] border bg-transparent text-center text-lg md:text-xl font-semibold text-white outline-none transition-all duration-500 ease-in-out focus:border-cnx-primary-light focus:ring-[3px] focus:ring-cnx-primary-light/50 focus:bg-[#004750]/20 focus:shadow-[2px_0_8px_3px_rgba(84,202,180,0.25)]"
                  :class="otpDigits[index] ? 'border-white' : 'border-white/50'"
                  @input="onOtpInput(index, $event)"
                  @keydown="onOtpKeydown(index, $event)"
                  @paste="onOtpPaste"
                />
              </div>
              <p
                v-if="otpError"
                class="text-center text-[10px] leading-[14px] text-[#ff4e45]"
              >{{ otpError }}</p>
            </div>
          </div>

          <!-- Password Section -->
          <div class="flex flex-col gap-6">
            <!-- Error message -->
            <div
              v-if="formError"
              class="rounded-xl border border-cnx-error/30 bg-cnx-error/10 px-4 py-3 text-sm text-cnx-error"
            >
              {{ formError }}
            </div>

            <!-- New Password -->
            <div class="flex flex-col gap-1">
              <span class="text-sm text-white">{{
                t("forgotPassword.newPassword")
              }}</span>
              <GradientInput
                v-model="newPassword"
                :type="showNewPassword ? 'text' : 'password'"
                highlight-when-filled
                :placeholder="t('forgotPassword.newPasswordPlaceholder')"
                class="h-[38px] pr-10"
              >
                <template #suffix>
                  <button
                    type="button"
                    class="text-white/50 transition-colors hover:text-white"
                    @click="showNewPassword = !showNewPassword"
                  >
                    <Eye v-if="showNewPassword" class="size-4" />
                    <EyeOff v-else class="size-4" />
                  </button>
                </template>
              </GradientInput>
              <span v-if="newPasswordError" class="text-xs text-cnx-error">{{
                newPasswordError
              }}</span>

              <!-- Password Rules (below New Password) -->
              <div class="flex flex-col gap-1 pt-1">
                <div
                  v-for="rule in passwordRules"
                  :key="rule.key"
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
                    >{{ rule.label }}</span
                  >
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
                      {{ t("forgotPassword.specialCharsHint") }}
                      <div
                        class="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#0a2e33]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Confirm Password -->
            <div class="flex flex-col gap-1">
              <span class="text-sm text-white">{{
                t("forgotPassword.confirmNewPassword")
              }}</span>
              <GradientInput
                v-model="confirmPassword"
                :type="showConfirmPassword ? 'text' : 'password'"
                highlight-when-filled
                :placeholder="t('forgotPassword.confirmPasswordPlaceholder')"
                class="h-[38px] pr-10"
              >
                <template #suffix>
                  <button
                    type="button"
                    class="text-white/50 transition-colors hover:text-white"
                    @click="showConfirmPassword = !showConfirmPassword"
                  >
                    <Eye v-if="showConfirmPassword" class="size-4" />
                    <EyeOff v-else class="size-4" />
                  </button>
                </template>
              </GradientInput>
              <span
                v-if="confirmPasswordError"
                class="text-xs text-cnx-error"
                >{{ confirmPasswordError }}</span
              >
            </div>
          </div>
        </div>
      </div>

      <!-- Buttons: Reset Password + Back -->
      <form
        class="flex w-full flex-col gap-4 md:flex-row"
        novalidate
        @submit.prevent="handleResetPassword"
      >
        <button
          type="button"
          class="order-2 flex h-12 items-center justify-center rounded-[14px] border border-cnx-primary-light px-6 text-base font-semibold text-white transition-colors hover:bg-cnx-primary-light/10 md:order-1 md:flex-1"
          @click="step = 'email'"
        >
          {{ t("forgotPassword.back") }}
        </button>
        <button
          type="submit"
          :disabled="resetLoading"
          class="order-1 relative flex h-12 items-center justify-center overflow-hidden rounded-[14px] px-6 text-base font-semibold text-white transition-all hover:brightness-110 disabled:cursor-not-allowed md:order-2 md:flex-1"
          :class="
            !allRulesValid || otpCode.length !== 6 || !confirmPassword
              ? 'opacity-40'
              : ''
          "
        >
          <img
            src="~/assets/images/login-btn-bg.png"
            alt=""
            class="pointer-events-none absolute inset-0 h-full w-full rounded-[14px] object-cover"
          />
          <Loader2 v-if="resetLoading" class="relative size-5 animate-spin" />
          <span v-else class="relative">{{
            t("forgotPassword.resetButton")
          }}</span>
        </button>
      </form>
    </div>
  </Transition>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
