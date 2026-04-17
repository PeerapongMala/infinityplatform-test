/**
 * Deposit Preview — runs step 0 + step 1 of deposit flow
 * to get step2AdditionalData (minAmount, maxAmount, description)
 * without actually submitting a deposit
 */

function mergeSetCookies(existingCookies: string, response: { headers: Headers }): string {
  const setCookies = response.headers.getSetCookie?.() || []
  if (setCookies.length === 0) return existingCookies

  const cookieMap = new Map<string, string>()
  if (existingCookies) {
    for (const part of existingCookies.split(';')) {
      const [name, ...rest] = part.trim().split('=')
      if (name) cookieMap.set(name.trim(), rest.join('='))
    }
  }

  for (const sc of setCookies) {
    const [nameVal] = sc.split(';')
    if (!nameVal) continue
    const [name, ...rest] = nameVal.split('=')
    if (name) cookieMap.set(name.trim(), rest.join('='))
  }

  return Array.from(cookieMap.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ')
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const apiBaseUrl = config.apiBaseUrl
  const depositUrl = `${apiBaseUrl}/client-api/deposit`

  const body = await readBody(event)
  const { account, paymentSystemId } = body
  const authHeader = getHeader(event, 'authorization')

  if (!account || !paymentSystemId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing required parameters' })
  }

  const headers: Record<string, string> = {
    'content-type': 'application/json',
    'accept': 'application/json',
  }
  if (authHeader) {
    headers['authorization'] = authHeader
  }

  let cookies = getHeader(event, 'cookie') || ''
  if (cookies) {
    headers['cookie'] = cookies
  }

  try {
    // Step 0: get form fields
    const step0 = await $fetch.raw(depositUrl, {
      method: 'POST',
      headers,
      body: {},
      ignoreResponseError: true,
    })

    cookies = mergeSetCookies(cookies, step0)
    headers['cookie'] = cookies

    const step0Data = step0._data as any
    const fields = step0Data?.form?.fields || []
    const flowInstance = fields.find((f: any) => f.name === 'flow_deposit_instance')?.value

    if (!flowInstance) {
      return { error: 'No flow instance' }
    }

    // Step 1: submit account + paymentSystem to get step2AdditionalData
    const step1 = await $fetch.raw(depositUrl, {
      method: 'POST',
      headers,
      body: {
        form: {
          flow_deposit_instance: flowInstance,
          flow_deposit_step: '1',
          account: account,
          paymentSystem: String(paymentSystemId),
        },
      },
      ignoreResponseError: true,
    })

    const step1Data = step1._data as any

    return {
      step2AdditionalData: step1Data?.step2AdditionalData || null,
      formErrors: step1Data?.form?.errors || [],
    }
  } catch {
    return { step2AdditionalData: null }
  }
})
