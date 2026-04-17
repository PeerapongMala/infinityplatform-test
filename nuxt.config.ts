// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['~/assets/css/tailwind.css'],

  vite: {
    plugins: [tailwindcss()],
  },

  modules: ['shadcn-nuxt', '@nuxtjs/i18n'],

  i18n: {
    locales: [
      { code: 'en', name: 'English', file: 'en.json' },
      { code: 'th', name: 'ไทย', file: 'th.json' },
      { code: 'ms', name: 'Melayu', file: 'ms.json' },
      { code: 'lo', name: 'ລາວ', file: 'lo.json' },
      { code: 'zh', name: '中文', file: 'zh.json' },
    ],
    defaultLocale: 'en',
    langDir: '../i18n/locales',
    strategy: 'no_prefix',
  },

  shadcn: {
    prefix: '',
    componentDir: './app/components/ui',
  },

  app: {
    head: {
      meta: [
        { name: 'app-commit', content: process.env.NUXT_PUBLIC_APP_COMMIT || 'dev' },
      ],
    },
  },

  // Runtime config (can override via NUXT_PUBLIC_* env vars)
  runtimeConfig: {
    // Server-only, available via useRuntimeConfig()
    // Can be overridden with NUXT_API_BASE_URL env variable
    apiBaseUrl: 'http://localhost:8080',
    // MT5 CMS API (NUXT_MT5_API_URL / NUXT_MT5_API_KEY)
    mt5ApiUrl: '',
    mt5ApiKey: '',
    // AES-256-CBC encryption for iframe user_id (NUXT_ENCRYPTION_KEY / NUXT_ENCRYPTION_IV)
    encryptionKey: '',
    encryptionIv: '',
    // Stackup Points API (NUXT_STACKUP_API_URL / NUXT_STACKUP_API_TOKEN)
    stackupApiUrl: '',
    stackupApiToken: '',
    // Challenge API (NUXT_CHALLENGE_API_URL / NUXT_CHALLENGE_CLIENT_ID / NUXT_CHALLENGE_CLIENT_SECRET)
    challengeApiUrl: '',
    challengeClientId: '',
    challengeClientSecret: '',

    public: {
      // Dev auto-login credentials (NUXT_PUBLIC_DEV_AUTH_EMAIL / NUXT_PUBLIC_DEV_AUTH_PASSWORD)
      devAuthEmail: '',
      devAuthPassword: '',
      // Dev 2FA auto-fill code (NUXT_PUBLIC_DEV_2FA_CODE)
      dev2faCode: '',
      // Git commit hash for version tracking (NUXT_PUBLIC_APP_COMMIT)
      appCommit: 'dev',
      // Promotion iframe base URL (NUXT_PUBLIC_PROMOTION_BASE_URL)
      promotionBaseUrl: '',
      // Challenge iframe base URL (NUXT_PUBLIC_CHALLENGE_BASE_URL)
      challengeBaseUrl: '',
      // IB Dashboard iframe base URL (NUXT_PUBLIC_IB_DASHBOARD_BASE_URL)
      ibDashboardBaseUrl: '',
      // Feature flag: SMS Notifications card in Security page (NUXT_PUBLIC_FEATURE_SMS_NOTIFICATIONS)
      featureSmsNotifications: 'false',
    },
  },
})