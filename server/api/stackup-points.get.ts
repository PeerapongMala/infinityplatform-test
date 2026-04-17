export default defineEventHandler(async (event) => {
  // Require client Authorization header
  const authHeader = getHeader(event, 'authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    throw createError({ statusCode: 401, message: 'Unauthorized' })
  }

  const config = useRuntimeConfig()
  const { stackupApiUrl, stackupApiToken, apiBaseUrl } = config

  if (!stackupApiUrl || !stackupApiToken) {
    throw createError({ statusCode: 500, message: 'Stackup API not configured' })
  }

  // Get real user_id from backend profile (prevents client spoofing)
  const profile = await $fetch<{ id: number }>(`${apiBaseUrl}/client-api/profile`, {
    headers: { Authorization: authHeader },
  })

  if (!profile?.id) {
    throw createError({ statusCode: 401, message: 'Invalid token' })
  }

  const userId = profile.id

  // Call Windmill Stackup API (server-side only)
  const data = await $fetch<{
    success: boolean
    current_points: number
    total_earned_points: number
    deposit_earned_points: number
  }>(stackupApiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${stackupApiToken}`,
    },
    body: {
      user_id: userId,
      db: '$res:f/connext/db_bonus',
      mysql_resource: '$res:f/connext/transaction_sql',
    },
  })

  // Return only safe fields to client
  return {
    currentPoints: data.current_points ?? 0,
    totalEarnedPoints: data.total_earned_points ?? 0,
    depositEarnedPoints: data.deposit_earned_points ?? 0,
  }
})
