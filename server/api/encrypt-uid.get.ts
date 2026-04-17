import crypto from 'crypto'

export default defineEventHandler(async (event) => {
  // Require Authorization header
  const authHeader = getHeader(event, 'authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    throw createError({ statusCode: 401, message: 'Unauthorized' })
  }

  const config = useRuntimeConfig()
  const key = config.encryptionKey as string
  const iv = config.encryptionIv as string

  if (!key || !iv) {
    throw createError({ statusCode: 500, message: 'Encryption not configured' })
  }

  // Fetch authenticated user's profile from backend to get real user ID
  const profile = await $fetch<{ id: number }>(`${config.apiBaseUrl}/client-api/profile`, {
    headers: { Authorization: authHeader },
  })

  if (!profile?.id) {
    throw createError({ statusCode: 401, message: 'Invalid token' })
  }

  // Match PHP: openssl_encrypt($uid, 'aes-256-cbc', $key, 0, $iv) → base64
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv)
  let encrypted = cipher.update(String(profile.id), 'utf8', 'base64')
  encrypted += cipher.final('base64')

  return { encrypted }
})
