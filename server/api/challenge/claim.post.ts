export default defineEventHandler(async (event) => {
  const authHeader = getHeader(event, 'authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    throw createError({ statusCode: 401, message: 'Unauthorized' })
  }

  const body = await readBody<{ challenge_id: string }>(event)
  if (!body?.challenge_id) {
    throw createError({ statusCode: 400, message: 'challenge_id is required' })
  }

  const userId = await resolveUserId(authHeader)

  return challengeApiFetch('/challenges/claim', userId, {
    method: 'POST',
    body: { challenge_id: body.challenge_id },
  })
})
