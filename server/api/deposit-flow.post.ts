/**
 * Multi-step deposit flow via /client-api/deposit (JSON API)
 *
 * Step 0: POST /client-api/deposit {} → get form fields + flow_deposit_instance
 * Step 1: POST /client-api/deposit { form: { ...flat } } → submit account + paymentSystem
 * Step 2: POST /client-api/deposit { form: { ...flat } } → submit amount + extra fields
 * Step 3: POST /client-api/deposit { form: { ...flat } } → confirm → get redirectUrl
 *
 * IMPORTANT: Cookies must be forwarded between steps (backend uses PHP sessions for CSRF)
 */

/**
 * Extract set-cookie headers from a response and merge with existing cookies
 */
function mergeSetCookies(existingCookies: string, response: { headers: Headers }): string {
  const setCookies = response.headers.getSetCookie?.() || []
  if (setCookies.length === 0) return existingCookies

  // Parse existing cookies into a map
  const cookieMap = new Map<string, string>()
  if (existingCookies) {
    for (const part of existingCookies.split(';')) {
      const [name, ...rest] = part.trim().split('=')
      if (name) cookieMap.set(name.trim(), rest.join('='))
    }
  }

  // Add/override with new cookies from set-cookie
  for (const sc of setCookies) {
    const [nameVal] = sc.split(';')
    const [name, ...rest] = nameVal.split('=')
    if (name) cookieMap.set(name.trim(), rest.join('='))
  }

  // Rebuild cookie string
  return Array.from(cookieMap.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ')
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const apiBaseUrl = config.apiBaseUrl
  const depositUrl = `${apiBaseUrl}/client-api/deposit`

  const body = await readBody(event)
  const { account, paymentSystemId, amount, calculatedAmount, token } = body

  const headers: Record<string, string> = {
    'content-type': 'application/json',
    'accept': 'application/json',
  }
  if (token) {
    headers['authorization'] = `Bearer ${token}`
  }

  // Start with browser cookies, then accumulate backend set-cookie responses
  let cookies = getHeader(event, 'cookie') || ''
  if (cookies) {
    headers['cookie'] = cookies
  }

  try {
    // ============================================
    // Step 0: POST /client-api/deposit {} → get form definition
    // ============================================
    const step0 = await $fetch.raw(depositUrl, {
      method: 'POST',
      headers,
      body: {},
      ignoreResponseError: true,
    })

    // Forward cookies from step 0 response
    cookies = mergeSetCookies(cookies, step0)
    headers['cookie'] = cookies

    const step0Data = step0._data as any
    const fields = step0Data?.form?.fields || []
    const flowInstance = fields.find((f: any) => f.name === 'flow_deposit_instance')?.value

    if (!flowInstance) {
      return { error: 'Step 0: no flow_deposit_instance' }
    }

    const paymentSystemValue = String(paymentSystemId)
    // console.log('[Deposit Flow] Step 0 OK — instance:', flowInstance, 'paymentSystem:', paymentSystemValue)

    // ============================================
    // Step 1: Submit account + paymentSystem (FLAT format)
    // ============================================
    const step1Body = {
      form: {
        flow_deposit_instance: flowInstance,
        flow_deposit_step: '1',
        account: account,
        paymentSystem: paymentSystemValue,
      },
    }

    // console.log('[Deposit Flow] Step 1 — submitting')

    const step1 = await $fetch.raw(depositUrl, {
      method: 'POST',
      headers,
      body: step1Body,
      ignoreResponseError: true,
    })

    // Forward cookies from step 1 response
    cookies = mergeSetCookies(cookies, step1)
    headers['cookie'] = cookies

    const step1Data = step1._data as any
    const step1Errors = step1Data?.form?.errors || []

    // console.log('[Deposit Flow] Step 1 — status:', step1.status, 'errors:', step1Errors)

    if (step1Errors.length > 0) {
      const fieldErrors = (step1Data?.form?.fields || [])
        .filter((f: any) => f.errors?.length > 0)
        .map((f: any) => ({ name: f.name, errors: f.errors }))
      return {
        error: 'Step 1 failed',
        fieldErrors: fieldErrors.map((e: any) => `${e.name}: ${e.errors[0]}`),
      }
    }

    // Step 1 succeeded → step1Data has step 2 fields
    const step2Fields = step1Data?.form?.fields || []
    const step2Additional = step1Data?.step2AdditionalData
    const currentStep = step2Fields.find((f: any) => f.name === 'flow_deposit_step')?.value

    // console.log('[Deposit Flow] Step 1 OK → now at step:', currentStep)
    // console.log('[Deposit Flow] Step 2 fields:', step2Fields.map((f: any) => f.name))

    // ============================================
    // Step 2: Submit amount + any extra PSP-specific fields
    // ============================================
    const step2Body: Record<string, any> = {
      flow_deposit_instance: flowInstance,
      flow_deposit_step: '2',
      amount: String(amount),
    }

    if (calculatedAmount) {
      step2Body.calculatedAmount = String(calculatedAmount)
    }

    // Include default values for any extra fields the PSP requires
    for (const field of step2Fields) {
      if (['flow_deposit_instance', 'flow_deposit_step', 'amount', 'calculatedAmount'].includes(field.name)) continue
      if (field.value !== null && field.value !== undefined) {
        step2Body[field.name] = field.value
      }
    }

    // console.log('[Deposit Flow] Step 2 — submitting:', JSON.stringify({ form: step2Body }))

    const step2 = await $fetch.raw(depositUrl, {
      method: 'POST',
      headers,
      body: { form: step2Body },
      ignoreResponseError: true,
    })

    // Forward cookies from step 2 response
    cookies = mergeSetCookies(cookies, step2)
    headers['cookie'] = cookies

    const step2Data = step2._data as any
    const step2Errors = step2Data?.form?.errors || []
    const step2FieldErrors = (step2Data?.form?.fields || [])
      .filter((f: any) => f.errors?.length > 0)
      .map((f: any) => ({ name: f.name, errors: f.errors }))
    const step2ResultStep = (step2Data?.form?.fields || [])
      .find((f: any) => f.name === 'flow_deposit_step')?.value

    // console.log('[Deposit Flow] Step 2 — status:', step2.status, 'resultStep:', step2ResultStep, 'formErrors:', step2Errors, 'fieldErrors:', step2FieldErrors)

    if (step2Data?.depositResult?.redirectUrl) {
      return { redirectUrl: step2Data.depositResult.redirectUrl }
    }

    if (step2ResultStep === '2' || step2Errors.length > 0 || step2FieldErrors.length > 0) {
      return {
        error: 'Step 2 failed',
        fieldErrors: step2FieldErrors.map((e: any) => `${e.name}: ${e.errors[0]}`),
      }
    }

    // ============================================
    // Step 3: Confirm → get PSP redirect
    // ============================================
    const step3Fields = step2Data?.form?.fields || []
    const step3Body: Record<string, any> = {
      flow_deposit_instance: flowInstance,
      flow_deposit_step: '3',
    }

    // Include ALL step 3 field values (even null ones — some may be required as empty)
    for (const field of step3Fields) {
      if (['flow_deposit_instance', 'flow_deposit_step'].includes(field.name)) continue
      step3Body[field.name] = field.value ?? ''
    }

    // console.log('[Deposit Flow] Step 3 — submitting:', JSON.stringify({ form: step3Body }))

    const step3 = await $fetch.raw(depositUrl, {
      method: 'POST',
      headers,
      body: { form: step3Body },
      ignoreResponseError: true,
    })

    const step3Data = step3._data as any

    // console.log('[Deposit Flow] Step 3 — status:', step3.status)
    // console.log('[Deposit Flow] Step 3 response:', JSON.stringify(step3Data, null, 2))

    // Log ALL step 3 data for debugging
    // console.log('[Deposit Flow] ========== STEP 3 FULL DATA ==========')
    // console.log('[Deposit Flow] Step 3 — ส่งไป backend:', JSON.stringify({ form: step3Body }, null, 2))
    // console.log('[Deposit Flow] Step 3 — backend ตอบกลับ:', JSON.stringify(step3Data, null, 2))
    // console.log('[Deposit Flow] Step 3 — depositResult:', JSON.stringify(step3Data?.depositResult, null, 2))
    // console.log('[Deposit Flow] Step 3 — step2AdditionalData:', JSON.stringify(step3Data?.step2AdditionalData, null, 2))
    // console.log('[Deposit Flow] Step 3 — step3AdditionalData:', JSON.stringify(step3Data?.step3AdditionalData, null, 2))
    // console.log('[Deposit Flow] Step 3 — pspStrategy:', step3Data?.pspStrategy)
    // console.log('[Deposit Flow] Step 3 — transactionId:', step3Data?.transactionId)
    // console.log('[Deposit Flow] Step 3 — localDepositorRequestId:', step3Data?.localDepositorRequestId)
    // console.log('[Deposit Flow] Step 3 — form fields:', (step3Data?.form?.fields || []).map((f: any) => ({ name: f.name, value: f.value, errors: f.errors })))
    // console.log('[Deposit Flow] Step 3 — form errors:', step3Data?.form?.errors)
    // console.log('[Deposit Flow] =====================================')

    if (step3Data?.depositResult?.redirectUrl) {
      // console.log('[Deposit Flow] ✅ PSP redirect URL:', step3Data.depositResult.redirectUrl)
      return {
        redirectUrl: step3Data.depositResult.redirectUrl,
        depositResult: step3Data.depositResult,
        transactionId: step3Data.transactionId,
        pspStrategy: step3Data.pspStrategy,
      }
    }

    return {
      error: 'Step 3: no redirectUrl',
      depositResult: step3Data?.depositResult,
      transactionId: step3Data?.transactionId,
      pspStrategy: step3Data?.pspStrategy,
      step3AdditionalData: step3Data?.step3AdditionalData,
      formErrors: step3Data?.form?.errors,
      fieldErrors: (step3Data?.form?.fields || [])
        .filter((f: any) => f.errors?.length > 0)
        .map((f: any) => ({ name: f.name, errors: f.errors })),
    }
  } catch (error: any) {
    console.error('[Deposit Flow Error]', error)
    return { error: error.message || 'Deposit flow failed' }
  }
})
