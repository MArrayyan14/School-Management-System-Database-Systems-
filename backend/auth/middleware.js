import jwt from 'jsonwebtoken'
import db from './db.js'
import { getSecret } from './config.js'
import { isAllowed, TEACHER } from './permissions.js'
import { fail } from './respond.js'

// Paths that stay public (relative to /api).
const PUBLIC_PATHS = new Set(['/', '/health'])

async function authenticate(req, res, next) {
  if (req.method === 'OPTIONS' || PUBLIC_PATHS.has(req.path)) return next()

  const [scheme, token] = (req.headers.authorization || '').split(' ')
  if (scheme !== 'Bearer' || !token) {
    return fail(res, 401, 'UNAUTHENTICATED', 'Please sign in to continue.')
  }

  try {
    const payload = jwt.verify(token, getSecret())
    const { rows } = await db.query(
      `SELECT user_id, login_id, role, teacher_id, department_head_id, is_active
       FROM app_user WHERE user_id = $1`,
      [payload.sub]
    )
    const user = rows[0]
    if (!user) {
      return fail(res, 401, 'UNAUTHENTICATED', 'Your session is no longer valid. Please sign in again.')
    }
    if (!user.is_active) {
      return fail(res, 401, 'ACCOUNT_DISABLED', 'This account has been disabled.')
    }
    req.user = user
    return next()
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return fail(res, 401, 'TOKEN_EXPIRED', 'Your session has expired. Please sign in again.')
    }
    if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
      return fail(res, 401, 'INVALID_TOKEN', 'Your session is not valid. Please sign in again.')
    }
    return next(err)
  }
}

function authorize(req, res, next) {
  if (req.method === 'OPTIONS' || PUBLIC_PATHS.has(req.path)) return next()

  if (!isAllowed(req.user.role, req.method, req.path)) {
    return fail(res, 403, 'FORBIDDEN', 'You do not have permission to do this.')
  }

  // A teacher always marks attendance as themselves, whatever the client sends.
  if (req.user.role === TEACHER && req.method === 'POST' && req.path === '/attendance/bulk') {
    req.body = { ...(req.body || {}), marked_by_teacher_id: req.user.teacher_id }
  }
  return next()
}

export { authenticate, authorize }
