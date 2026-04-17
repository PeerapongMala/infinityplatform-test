/**
 * Composable to build iframe URLs with encrypted user_id
 * Replaces {token} placeholder in base URL with AES-256-CBC encrypted client.id
 */
export function useEncryptedIframeUrl(baseUrl: string) {
  const { accessToken } = useAuth()
  const iframeUrl = ref('')

  const buildUrl = async () => {
    if (!baseUrl) {
      iframeUrl.value = ''
      return
    }

    if (!baseUrl.includes('{token}')) {
      iframeUrl.value = baseUrl
      return
    }

    if (!accessToken.value) {
      iframeUrl.value = ''
      return
    }

    try {
      const { encrypted } = await $fetch<{ encrypted: string }>('/api/encrypt-uid', {
        headers: { Authorization: `Bearer ${accessToken.value}` },
      })
      iframeUrl.value = baseUrl.replace('{token}', encodeURIComponent(encrypted))
    }
    catch {
      iframeUrl.value = ''
    }
  }

  watch(() => accessToken.value, buildUrl, { immediate: true })

  return { iframeUrl }
}
