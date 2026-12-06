let warned = false

// Read lazily so it works whether or not dotenv has already run.
function getSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET
  if (!warned) {
    console.warn('[auth] JWT_SECRET is not set in backend/.env - using an insecure development secret.')
    warned = true
  }
  return 'dev-only-insecure-secret-change-me'
}

function getTtl() {
  return process.env.JWT_EXPIRES_IN || '8h'
}

export { getSecret, getTtl }
