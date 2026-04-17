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
    const payload: Record<string, any> = { login: body.login }
    if (body.connectionId) payload.connectionId = body.connectionId

    const response = await $fetch.raw(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.mt5ApiKey}`,
      },
      body: payload,
      ignoreResponseError: true,
    })

    return response._data
  } catch (e: any) {
    console.error('[MT5 delete] Error:', e?.data || e?.message || e)
    throw createError({
      statusCode: e?.statusCode || 502,
      message: e?.data?.message || e?.message || 'MT5 API call failed',
    })
  }
})
