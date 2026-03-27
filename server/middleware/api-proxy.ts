export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const path = event.path

  // Proxy /client-api/** and /api/vauth/** requests to backend
  // NOTE: These prefixes must match API_BASE and VAUTH_BASE in ~/constants/api.ts
  if (path.startsWith('/client-api/') || path.startsWith('/api/vauth/') || path.startsWith('/uploads/') || path.startsWith('/funds/deposit/')) {
    const apiBaseUrl = config.apiBaseUrl
    const targetUrl = `${apiBaseUrl}${path}`

    try {
      const response = await $fetch.raw(targetUrl, {
        method: event.method,
        headers: event.headers,
        body: event.method !== 'GET' && event.method !== 'HEAD' ? await readBody(event) : undefined,
        ignoreResponseError: true,
      })

      // Copy response headers
      for (const [key, value] of Object.entries(response.headers)) {
        if (value) {
          setResponseHeader(event, key, value)
        }
      }

      // Set status code (including 4xx/5xx from backend)
      setResponseStatus(event, response.status)

      return response._data
    } catch (error: any) {
      console.error('[API Proxy Error]', error)
      throw createError({
        statusCode: 502,
        statusMessage: error.message || 'Bad Gateway',
      })
    }
  }
})
