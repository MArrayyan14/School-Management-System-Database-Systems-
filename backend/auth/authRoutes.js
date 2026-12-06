import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import db from './db.js'
import { getSecret, getTtl } from './config.js'
import { authenticate } from './middleware.js'
import { fail } from './respond.js'

const router = express.Router()

// Used to keep response time similar when the login ID does not exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10)

const USER_SQL = `
  SELECT u.user_id, u.login_id, u.password_hash, u.role, u.is_active,
         u.teacher_id, u.department_head_id,
         CASE u.role
           WHEN 'Administrator' THEN 'Administrator'
           WHEN 'Teacher'       THEN t.first_name || ' ' || t.last_name
           ELSE                      d.first_name || ' ' || d.last_name
         END AS full_name
  FROM app_user u
  LEFT JOIN teacher t         ON t.teacher_id = u.teacher_id
  LEFT JOIN department_head d ON d.department_head_id = u.department_head_id`

function publicUser(row) {
  return {
    user_id: row.user_id,
    login_id: row.login_id,
    role: row.role,
    full_name: row.full_name,
    teacher_id: row.teacher_id,
    department_head_id: row.department_head_id,
  }
}

router.post('/login', express.json(), async (req, res, next) => {
  try {
    const loginId = String(req.body?.login_id ?? '').trim()
    const password = String(req.body?.password ?? '')
    if (!loginId || !password) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Enter your ID and password.')
    }

    const { rows } = await db.query(`${USER_SQL} WHERE LOWER(u.login_id) = LOWER($1)`, [loginId])
    const row = rows[0]
    const matches = await bcrypt.compare(password, row ? row.password_hash : DUMMY_HASH)

    if (!row || !matches) {
      return fail(res, 401, 'INVALID_CREDENTIALS', 'Incorrect ID or password.')
    }
    if (!row.is_active) {
      return fail(res, 403, 'ACCOUNT_DISABLED', 'This account has been disabled. Contact the administrator.')
    }

    const token = jwt.sign({ sub: row.user_id, role: row.role }, getSecret(), { expiresIn: getTtl() })
    return res.json({ success: true, data: { token, user: publicUser(row) } })
  } catch (err) {
    return next(err)
  }
})

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const { rows } = await db.query(`${USER_SQL} WHERE u.user_id = $1`, [req.user.user_id])
    if (!rows[0]) return fail(res, 401, 'UNAUTHENTICATED', 'Please sign in again.')
    return res.json({ success: true, data: publicUser(rows[0]) })
  } catch (err) {
    return next(err)
  }
})

export default router
