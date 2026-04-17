export default defineEventHandler(async (event) => {
  const authHeader = getHeader(event, 'authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    throw createError({ statusCode: 401, message: 'Unauthorized' })
  }

  const query = getQuery(event)
  const period = query.period === 'monthly' ? 'monthly' : 'weekly'

  const userId = await resolveUserId(authHeader)

  return challengeApiFetch(`/profile/trading-chart?period=${period}`, userId)
})
