export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const body = await readBody<{ login: number; connectionId?: string }>(event)

  if (!body?.login) {
    throw createError({ statusCode: 400, message: 'login is required' })
  }

  if (!config.mt5ApiKey) {
    throw createError({ statusCode: 500, message: 'MT5 API key not configured' })
  }

  try {
    const url = `${config.mt5ApiUrl}/api/mt5/account/delete`
    console.log('[MT5 delete] Calling:', url)
    const payload: Record<string, any> = { login: body.login }
    if (body.connectionId) payload.connectionId = body.connectionId
    console.log('[MT5 delete] Body:', JSON.stringify(payload))

    const response = await $fetch.raw(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.mt5ApiKey}`,
      },
      body: payload,
      ignoreResponseError: true,
    })

    console.log('[MT5 delete] Status:', response.status)
    console.log('[MT5 delete] Response:', JSON.stringify(response._data))
    return response._data
  } catch (e: any) {
    console.error('[MT5 delete] Error:', e?.data || e?.message || e)
    throw createError({
      statusCode: e?.statusCode || 502,
      message: e?.data?.message || e?.message || 'MT5 API call failed',
    })
  }
})
