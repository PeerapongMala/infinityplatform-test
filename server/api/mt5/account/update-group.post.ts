/**
 * MT5 Account Update Group
 * - Without login: validate mode — compute group name only
 * - With login: compute group name + call MT5 API to update
 */

const TITLE_MAP: Record<string, string> = {
  'standard': 'Standard',
  'ultra': 'Ultra',
  'micro': 'Micro',
  'no swap': 'NoSwap',
  'standard no swap': 'StandardNoSwap',
  'ultra gold': 'UltraGoldPromo',
  'ultra low': 'UltraLow',
}

const LEVERAGE_TIERS = [50, 100, 200, 500, 1000, 2000]

function computeGroupName(typeTitle: string, leverage: number, currency: string, category: string = 'live'): string | null {
  const mt5Name = TITLE_MAP[typeTitle.toLowerCase()]
  if (!mt5Name) return null

  const nextUp = LEVERAGE_TIERS.find(t => t > leverage)
  const suffix = nextUp ? `-x${nextUp}` : ''

  const prefix = category === 'demo' ? 'demo' : 'real'
  return `${prefix}\\Connextl\\B\\${mt5Name}-${currency}${suffix}`
}

interface UpdateGroupBody {
  login?: number
  typeTitle: string
  leverage: number
  currency: string
  category?: 'live' | 'demo'
  connectionId?: string
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const body = await readBody<UpdateGroupBody>(event)

  console.log('[MT5 update-group] Request body:', JSON.stringify(body))

  if (!body?.typeTitle || !body?.leverage || !body?.currency) {
    throw createError({ statusCode: 400, message: 'typeTitle, leverage, and currency are required' })
  }

  // Compute group name server-side
  const group = computeGroupName(body.typeTitle, body.leverage, body.currency, body.category || 'live')
  console.log('[MT5 update-group] Computed group:', group)

  if (!group) {
    throw createError({ statusCode: 400, message: `Unknown account type: ${body.typeTitle}` })
  }

  // Validate mode: no login → return computed group only
  if (!body.login) {
    return { success: true, group }
  }

  // Update mode: call MT5 API
  if (!config.mt5ApiKey) {
    throw createError({ statusCode: 500, message: 'MT5 API key not configured' })
  }

  try {
    const url = `${config.mt5ApiUrl}/api/mt5/account/update-group`
    const payload: Record<string, any> = { login: body.login, group }
    if (body.connectionId) payload.connectionId = body.connectionId
    console.log('[MT5 update-group] Calling:', url)
    console.log('[MT5 update-group] Payload:', JSON.stringify(payload))

    const response = await $fetch.raw(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.mt5ApiKey}`,
      },
      body: payload,
      ignoreResponseError: true,
    })

    console.log('[MT5 update-group] Status:', response.status)
    console.log('[MT5 update-group] Response:', JSON.stringify(response._data))

    return { success: response.status >= 200 && response.status < 300, group, data: response._data }
  } catch (e: any) {
    console.error('[MT5 update-group] Error:', e?.data || e?.message || e)
    throw createError({
      statusCode: e?.statusCode || 502,
      message: e?.data?.message || e?.message || 'MT5 API call failed',
    })
  }
})
