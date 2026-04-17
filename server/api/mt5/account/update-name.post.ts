export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const body = await readBody<{ login: number; name: string; connectionId?: string }>(event)

  if (!body?.login || !body?.name) {
    throw createError({ statusCode: 400, message: 'login and name are required' })
  }

  if (!config.mt5ApiKey) {
    throw createError({ statusCode: 500, message: 'MT5 API key not configured' })
  }

  try {
    const url = `${config.mt5ApiUrl}/api/mt5/account/update-name`

    const response = await $fetch.raw(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.mt5ApiKey}`,
      },
      body: body.connectionId
        ? { login: body.login, name: body.name, connectionId: body.connectionId }
        : { login: body.login, name: body.name },
      ignoreResponseError: true,
    })

    return response._data
  } catch (e: any) {
    console.error('[MT5 update-name] Error:', e?.data || e?.message || e)
    throw createError({
      statusCode: e?.statusCode || 502,
      message: e?.data?.message || e?.message || 'MT5 API call failed',
    })
  }
})
