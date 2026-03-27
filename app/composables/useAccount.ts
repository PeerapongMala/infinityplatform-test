/**
 * Account Composable
 * State management and API calls for account data
 */

import type {
  AccountDefinition,
  AccountCardData,
  AccountCategory,
} from '~/types/api/account'
import { API_BASE } from '~/constants/api'

// ============================================
// Helper: Map API data to AccountCard props
// ============================================

function mapToCardData(account: AccountDefinition): AccountCardData {
  const apiName = account.customFields?.find(f => f.name === 'name')?.value
  const localName = import.meta.client && account.login
    ? (localStorage.getItem(`account:name:${account.login}`) || undefined)
    : undefined
  return {
    accountId: account.login || account.loginSid || '',
    accountName: apiName || localName,
    amount: account.equity || 0,
    accountType: account.type?.category || 'live',
    accountTypeLabel: account.type?.title || 'Standard',
    balance: account.balance || 0,
    creditBonus: account.credit || 0,
    leverage: `1:${account.leverage || 200}`,
  }
}

// ============================================
// Composable
// ============================================

export function useAccount() {
  // Get auth token for API calls
  const { accessToken } = useAuth()

  // Helper: fetch with Authorization header
  const authFetch = <T>(url: string, options: Record<string, unknown> = {}) => {
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string> || {}),
    }
    if (accessToken.value) {
      headers['Authorization'] = `Bearer ${accessToken.value}`
    }
    return $fetch<T>(url, { ...options, headers })
  }

  // State
  const accounts = useState<AccountDefinition[]>('accounts', () => [])
  const loaded = useState('account:loaded', () => false)
  const loading = ref(false)
  const error = ref<string | null>(null)

  // ============================================
  // Computed - Filter accounts by category
  // ============================================

  const liveAccounts = computed(() =>
    accounts.value.filter(a => a.type?.category === 'live')
  )

  const demoAccounts = computed(() =>
    accounts.value.filter(a => a.type?.category === 'demo')
  )

  // ============================================
  // Computed - Map to AccountCard props
  // ============================================

  const liveAccountCards = computed<AccountCardData[]>(() =>
    liveAccounts.value.map(mapToCardData)
  )

  const demoAccountCards = computed<AccountCardData[]>(() =>
    demoAccounts.value.map(mapToCardData)
  )

  // ============================================
  // Actions
  // ============================================

  /**
   * Fetch accounts from API
   * @param category - Optional filter by category
   */
  const fetchAccounts = async (category?: AccountCategory) => {
    loading.value = true
    error.value = null

    try {
      const response = await authFetch<AccountDefinition[]>(`${API_BASE}/accounts`, {
        method: 'POST',
        body: category ? { category } : {},
      })
      const demoList = response.filter(a => a.type?.category === 'demo')
      accounts.value = response
      loaded.value = true
    }
    catch (e: any) {
      error.value = e?.data?.message || e?.message || 'Failed to load accounts'
      throw e
    }
    finally {
      loading.value = false
    }
  }

  /**
   * Get account by login ID
   */
  const getAccountByLogin = (login: string) => {
    return accounts.value.find(a => a.login === login || a.loginSid === login)
  }

  /**
   * Remove account from local state immediately
   */
  const removeAccount = (login: string) => {
    accounts.value = accounts.value.filter(
      a => a.login !== login && a.loginSid !== login
    )
  }

  /**
   * Fetch accounts only if not already loaded
   */
  const fetchAccountsIfNeeded = async () => {
    if (loaded.value && accounts.value.length > 0) return
    await fetchAccounts()
  }

  /**
   * Initialize accounts data
   */
  const initAccounts = async () => {
    await fetchAccounts()
  }

  return {
    // State
    accounts,
    loading,
    error,

    // Computed - filtered accounts
    liveAccounts,
    demoAccounts,

    // Computed - UI-ready data
    liveAccountCards,
    demoAccountCards,

    // Actions
    fetchAccounts,
    fetchAccountsIfNeeded,
    getAccountByLogin,
    removeAccount,
    initAccounts,
  }
}
