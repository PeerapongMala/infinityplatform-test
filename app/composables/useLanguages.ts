/**
 * Composable for fetching and caching available languages from dict/languages API.
 * Uses useState so the data is fetched once and shared across all components.
 * Also provides locale mapping utilities shared across auth pages.
 */
import { API_BASE } from '~/constants/api'

export function useLanguages() {
  // Temporary: restrict to locales with complete translations.
  // Set to null to show all languages from API.
  const ENABLED_LOCALES: string[] | null = ['en', 'th']
  
  const fallbackLanguages = [
    { code: 'en', name: 'English' },
    { code: 'th', name: 'ไทย' },
  ]

  const availableLanguages = useState('dict:languages', () => fallbackLanguages)
  const allLanguages = useState<{ code: string; name: string }[]>('dict:all-languages', () => fallbackLanguages)
  const fetched = useState('dict:languages:fetched', () => false)

  async function fetchLanguages() {
    if (fetched.value) return

    try {
      const response = await $fetch<{ name: string; language: string; nameNative: string }[]>(`${API_BASE}/dict/languages`)

      if (Array.isArray(response) && response.length > 0) {
        const mapped = response.map(lang => ({
          code: lang.language.toLowerCase(),
          name: lang.nameNative || lang.name,
        }))
        allLanguages.value = response.map(lang => ({
          code: lang.language.toLowerCase(),
          name: lang.name,
        }))
        availableLanguages.value = ENABLED_LOCALES
          ? mapped.filter(l => ENABLED_LOCALES.includes(l.code))
          : mapped
      }
    }
    catch {
      // API not available, use fallback
    }

    fetched.value = true
  }

  // Locale mapping utilities
  const { locale, locales } = useI18n()

  const i18nLocales = computed(() =>
    (locales.value as { code: string }[]).map(l => l.code),
  )

  function toLocaleCode(apiCode: string): string {
    const code = apiCode.toLowerCase()
    if (i18nLocales.value.includes(code)) return code
    const short = code.slice(0, 2)
    if (i18nLocales.value.includes(short)) return short
    return code
  }

  const currentLocaleLabel = computed(() => {
    const lang = availableLanguages.value.find(l => toLocaleCode(l.code) === locale.value)
    return lang?.name || locale.value.toUpperCase()
  })

  return {
    availableLanguages,
    allLanguages,
    fetchLanguages,
    i18nLocales,
    toLocaleCode,
    currentLocaleLabel,
  }
}
