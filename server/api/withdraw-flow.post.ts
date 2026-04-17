/**
 * Multi-step withdrawal flow via /client-api/payout (JSON API)
 *
 * FXBO payout uses Symfony multi-step form:
 * Step 0: POST {} → get form + instance token
 * Step 1: POST { account, paymentSystem (numeric ID), wallet (paymentDetailsId) }
 * Step 2: POST { amount + extra fields } → complete or step 3
 * Step 3: POST { confirm } → complete
 *
 * Cookies must be forwarded between steps (PHP sessions for CSRF)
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

async function postPayout(
  url: string,
  headers: Record<string, string>,
  body: any,
  cookieRef: { value: string },
): Promise<{ data: any; status: number }> {
  if (cookieRef.value) headers['cookie'] = cookieRef.value

  const resp = await $fetch.raw(url, {
    method: 'POST',
    headers,
    body,
    ignoreResponseError: true,
  })
  cookieRef.value = mergeSetCookies(cookieRef.value, resp)
  return { data: resp._data as any, status: resp.status }
}

function getFieldErrors(data: any): Array<{ name: string; errors: string[] }> {
  return (data?.form?.fields || [])
    .filter((f: any) => f.errors?.length > 0)
    .map((f: any) => ({ name: f.name, errors: f.errors }))
}

function getStepValue(data: any): string | undefined {
  return (data?.form?.fields || [])
    .find((f: any) => f.name === 'flow_withdrawal_step')?.value
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const payoutUrl = `${config.apiBaseUrl}/client-api/payout`

  const body = await readBody(event)
  const { account, paymentSystemId, amount, paymentDetailsId } = body
  const authHeader = getHeader(event, 'authorization')

  if (!account || !paymentSystemId || !amount) {
    throw createError({ statusCode: 400, statusMessage: 'Missing required parameters' })
  }
  const numAmount = Number(amount)
  if (isNaN(numAmount) || numAmount <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'Amount must be a positive number' })
  }

  const headers: Record<string, string> = {
    'content-type': 'application/json',
    'accept': 'application/json',
  }
  if (authHeader) headers['authorization'] = authHeader

  const cookieRef = { value: getHeader(event, 'cookie') || '' }

  try {
    // ============================================
    // Step 0: Get form definition + instance token
    // ============================================
    const step0 = await postPayout(payoutUrl, headers, {}, cookieRef)
    const fields0 = step0.data?.form?.fields || []
    const flowInstance = fields0.find((f: any) => f.name === 'flow_withdrawal_instance')?.value

    if (!flowInstance) {
      return { error: 'Step 0: no flow_withdrawal_instance' }
    }

    // ============================================
    // Step 1a: Submit account + paymentSystem → may trigger new fields (wallet)
    // ============================================
    const step1aBody: Record<string, any> = {
      flow_withdrawal_instance: flowInstance,
      flow_withdrawal_step: '1',
      account: account,
      paymentSystem: String(paymentSystemId),
    }

    let step1 = await postPayout(payoutUrl, headers, { form: step1aBody }, cookieRef)
    let step1Errors = getFieldErrors(step1.data)
    let step1Step = getStepValue(step1.data)

    // If step 1 returned wallet field, re-submit with SAME instance + payment detail ID
    if (step1Step === '1' && step1Errors.length > 0) {
      const step1Fields = step1.data?.form?.fields || []
      const hasWallet = step1Fields.some((f: any) => f.name === 'wallet')

      if (hasWallet) {
        const step1aInstance = step1Fields.find((f: any) => f.name === 'flow_withdrawal_instance')?.value || flowInstance
        const walletValue = String(paymentDetailsId || '')

        const step1bBody: Record<string, any> = {
          flow_withdrawal_instance: step1aInstance,
          flow_withdrawal_step: '1',
          account: account,
          paymentSystem: String(paymentSystemId),
          wallet: walletValue,
        }

        // Include any other fields from step 1a response (hidden fields, CSRF, etc.)
        for (const field of step1Fields) {
          if (step1bBody[field.name] !== undefined) continue
          if (['flow_withdrawal_instance', 'flow_withdrawal_step'].includes(field.name)) continue
          if (field.value !== null && field.value !== undefined) {
            step1bBody[field.name] = field.value
          }
        }

        step1 = await postPayout(payoutUrl, headers, { form: step1bBody }, cookieRef)
        step1Errors = getFieldErrors(step1.data)
        step1Step = getStepValue(step1.data)

      }
    }

    if (step1.data?.transactionId) {
      return { success: true, transactionId: step1.data.transactionId }
    }

    // If still on step 1 with errors, return them
    const step1FormErrors = step1.data?.form?.errors || []
    if (step1Step === '1' && (step1Errors.length > 0 || step1FormErrors.length > 0)) {
      return {
        error: 'Step 1 failed',
        fieldErrors: step1Errors.map((e: any) => `${e.name}: ${e.errors[0]}`),
      }
    }

    // Get the active instance (may have changed if we did step 1b)
    const activeInstance = (step1.data?.form?.fields || [])
      .find((f: any) => f.name === 'flow_withdrawal_instance')?.value || flowInstance

    // ============================================
    // Step 2: Submit amount + any extra fields
    // ============================================
    const step2Fields = step1.data?.form?.fields || []
    const step2Body: Record<string, any> = {
      flow_withdrawal_instance: activeInstance,
      flow_withdrawal_step: step1Step || '2',
    }

    for (const field of step2Fields) {
      if (['flow_withdrawal_instance', 'flow_withdrawal_step'].includes(field.name)) continue

      if (field.type === 'money' || field.name === 'amount') {
        step2Body[field.name] = String(amount)
      }
      else if (field.name === 'paymentDetails' || field.name === 'localDepositor' || field.name === 'wallet') {
        step2Body[field.name] = String(paymentDetailsId || '')
      }
      else if (field.value !== null && field.value !== undefined) {
        step2Body[field.name] = field.value
      }
    }

    if (!step2Body.amount) step2Body.amount = String(amount)

    const step2 = await postPayout(payoutUrl, headers, { form: step2Body }, cookieRef)
    const step2Errors = getFieldErrors(step2.data)
    const step2FormErrors = step2.data?.form?.errors || []
    const step2Step = getStepValue(step2.data)

    if (step2.data?.transactionId) {
      return { success: true, transactionId: step2.data.transactionId }
    }

    if (step2Errors.length > 0 || step2FormErrors.length > 0) {
      return {
        error: 'Step 2 failed',
        fieldErrors: step2Errors.map((e: any) => `${e.name}: ${e.errors[0]}`),
      }
    }

    // ============================================
    // Step 3: Confirm (if needed)
    // ============================================
    const step3Fields = step2.data?.form?.fields || []
    const step3Body: Record<string, any> = {
      flow_withdrawal_instance: activeInstance,
      flow_withdrawal_step: step2Step || '3',
    }

    for (const field of step3Fields) {
      if (['flow_withdrawal_instance', 'flow_withdrawal_step'].includes(field.name)) continue
      step3Body[field.name] = field.value ?? ''
    }

    const step3 = await postPayout(payoutUrl, headers, { form: step3Body }, cookieRef)
    const step3Errors = getFieldErrors(step3.data)

    if (step3.data?.transactionId) {
      return { success: true, transactionId: step3.data.transactionId }
    }

    if (step3Errors.length > 0 || step3.data?.form?.errors?.length > 0) {
      return {
        error: 'Step 3 failed',
        fieldErrors: step3Errors.map((e: any) => `${e.name}: ${e.errors[0]}`),
      }
    }

    return { success: true, transactionId: step3.data?.transactionId || null }
  }
  catch (error: any) {
    console.error('[Withdraw Flow Error]', error)
    return { error: 'Unable to process withdrawal. Please try again later.' }
  }
})
