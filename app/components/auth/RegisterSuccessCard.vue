<script setup lang="ts">
import { CircleCheck } from "lucide-vue-next";
import connextLogoWhite from "~/assets/images/connext-logo-white.png";

const props = withDefaults(
  defineProps<{
    email: string;
    password: string;
    devSkip?: boolean;
  }>(),
  {
    devSkip: false,
  },
);

const emit = defineEmits<{ next: [] }>();

const { t } = useI18n();
const { login } = useAuth();
const { resetRegistration } = useRegistration();

const statusMessage = ref(t("register.verifiedMessage"));
const hasError = ref(false);

onMounted(async () => {
  // Dev skip: use env credentials to auto-login instead of real registration data
  let email = props.email;
  let password = props.password;

  if (props.devSkip) {
    const { devAuthEmail, devAuthPassword } = useRuntimeConfig().public;
    if (devAuthEmail && devAuthPassword) {
      email = devAuthEmail as string;
      password = devAuthPassword as string;
    }
  }

  try {
    await login(email, password);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    emit("next");
  } catch {
    hasError.value = true;
    statusMessage.value = t("register.autoLoginFailed");
    resetRegistration();
    await new Promise((resolve) => setTimeout(resolve, 3000));
    navigateTo("/login");
  }
});
</script>

<template>
  <div class="min-h-screen sm:min-h-fit flex flex-col">
    <!-- Header: Logo + Language -->
    <div class="flex items-center justify-between mb-4 sm:mb-12">
      <img :src="connextLogoWhite" alt="Connext" class="h-8 w-auto" />
      <AuthLanguageSelector />
    </div>

    <!-- Heading (mobile only) -->
    <h1
      class="font-semibold text-base text-white mb-6 leading-6 block sm:hidden"
    >
      {{ t("register.heading") }}
    </h1>

    <!-- Content -->
    <div class="flex-1 flex items-center justify-center sm:flex-none">
      <div
        class="flex flex-col items-center gap-6 pb-12 rounded-[32px] backdrop-blur-[17px] bg-[rgba(0,71,80,0.2)] p-6 sm:backdrop-blur-none sm:bg-transparent sm:p-0 sm:pb-12 sm:rounded-none"
      >
        <CircleCheck :size="48" class="text-cnx-teal" :stroke-width="1.5" />

        <div class="flex flex-col items-center gap-6 text-center text-white">
          <h1
            class="font-semibold text-base sm:text-2xl leading-6 sm:leading-7"
          >
            {{ t("register.emailConfirmed") }}
          </h1>
          <p
            class="text-sm leading-[18px]"
            :class="hasError ? 'text-red-200' : ''"
          >
            {{ statusMessage }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
