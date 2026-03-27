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
    mt5ApiUrl: 'https://cms.connextfx.com',
    mt5ApiKey: '',

    public: {
      // Dev auto-login credentials (NUXT_PUBLIC_DEV_AUTH_EMAIL / NUXT_PUBLIC_DEV_AUTH_PASSWORD)
      devAuthEmail: '',
      devAuthPassword: '',
      // Dev 2FA auto-fill code (NUXT_PUBLIC_DEV_2FA_CODE)
      dev2faCode: '',
      // Git commit hash for version tracking (NUXT_PUBLIC_APP_COMMIT)
      appCommit: 'dev',
    },
  },
})