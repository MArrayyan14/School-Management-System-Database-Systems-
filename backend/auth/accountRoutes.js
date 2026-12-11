import express from 'express'
import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import db from './db.js'
import { fail } from './respond.js'

const router = express.Router()

const KINDS = {
  teachers: {
    table: 'teacher',
    idCol: 'teacher_id',
    fk: 'teacher_id',
    prefix: 'TCH',
    role: 'Teacher',
    fields: ['first_name', 'last_name', 'email', 'contact_number'],
    required: ['first_name', 'last_name', 'email'],
  },
  'department-heads': {
    table: 'department_head',
    idCol: 'department_head_id',
    fk: 'department_head_id',
    prefix: 'DPH',
    role: 'Department Head',
    fields: ['first_name', 'last_name', 'email', 'contact_number', 'department'],
    required: ['first_name', 'last_name', 'email', 'department'],
  },
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// No look-alike characters (0/O, 1/l/I) so passwords are easy to read out.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'

function generatePassword(length = 8) {
  let out = ''
  for (let i = 0; i < length; i += 1) out += ALPHABET[crypto.randomInt(ALPHABET.length)]
  return out
}

function validate(kind, body) {
  const details = []
  const values = {}
  for (const field of kind.fields) {
    const raw = body?.[field]
    const text = raw === undefined || raw === null ? '' : String(raw).trim()
    if (!text && kind.required.includes(field)) {
      details.push({ field, message: 'This field is required' })
    }
    values[field] = text === '' ? null : text
  }
  if (values.email && !EMAIL_RE.test(values.email)) {
    details.push({ field: 'email', message: 'Enter a valid email address' })
  }
  return { values, details }
}

function parseId(req, res) {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) {
    fail(res, 400, 'VALIDATION_ERROR', 'Invalid id.')
    return null
  }
  return id
}

function dbError(res, err, next) {
  if (err.code === '23505') {
    return fail(res, 409, 'DUPLICATE', 'A record with this email or login ID already exists.')
  }
    if (err.code === '23503' || err.code === '23001') {
    return fail(
      res,
      409,
      'IN_USE',
      'This person is linked to attendance or assessment records and cannot be deleted. Disable the account instead.'
    )
  }
  return next(err)
}

// Administrator only (also enforced by the permission rules).
router.use((req, res, next) => {
  if (req.user?.role === 'Administrator') return next()
  return fail(res, 403, 'FORBIDDEN', 'Only the administrator can manage staff accounts.')
})

router.param('kind', (req, res, next, value) => {
  const kind = KINDS[value]
  if (!kind) return fail(res, 404, 'NOT_FOUND', 'Unknown staff type.')
  req.kind = kind
  return next()
})

// List (with login status)
router.get('/:kind', async (req, res, next) => {
  const k = req.kind
  try {
    const q = String(req.query.q ?? '').trim()
    const { rows } = await db.query(
      `SELECT s.*, u.user_id, u.login_id, u.is_active
       FROM ${k.table} s
       LEFT JOIN app_user u ON u.${k.fk} = s.${k.idCol}
       WHERE ($1::text IS NULL
              OR s.first_name ILIKE $1 OR s.last_name ILIKE $1 OR s.email ILIKE $1
              OR (s.first_name || ' ' || s.last_name) ILIKE $1)
       ORDER BY s.last_name, s.first_name`,
      [q ? `%${q}%` : null]
    )
    return res.json({ success: true, data: rows, meta: { total: rows.length } })
  } catch (err) {
    return next(err)
  }
})

// Create the person AND their login in one statement
router.post('/:kind', async (req, res, next) => {
  const k = req.kind
  const { values, details } = validate(k, req.body)
  if (details.length) return fail(res, 400, 'VALIDATION_ERROR', 'Please fix the highlighted fields.', details)

  try {
    const password = generatePassword()
    const hash = await bcrypt.hash(password, 10)
    const params = k.fields.map((f) => values[f])
    const n = params.length
    const { rows } = await db.query(
      `WITH s AS (
         INSERT INTO ${k.table} (${k.fields.join(', ')})
         VALUES (${k.fields.map((_, i) => `$${i + 1}`).join(', ')})
         RETURNING *
       ), u AS (
         INSERT INTO app_user (login_id, password_hash, role, ${k.fk})
         SELECT $${n + 1}::text || LPAD(s.${k.idCol}::text, GREATEST(3, LENGTH(s.${k.idCol}::text)), '0'),
                $${n + 2}::text, $${n + 3}::text, s.${k.idCol}
         FROM s
         RETURNING user_id, login_id
       )
       SELECT s.*, u.user_id, u.login_id, TRUE AS is_active FROM s CROSS JOIN u`,
      [...params, k.prefix, hash, k.role]
    )
    const person = rows[0]
    return res.status(201).json({
      success: true,
      data: { person, credentials: { login_id: person.login_id, password } },
    })
  } catch (err) {
    return dbError(res, err, next)
  }
})

// Edit details
router.put('/:kind/:id', async (req, res, next) => {
  const k = req.kind
  const id = parseId(req, res)
  if (id === null) return undefined
  const { values, details } = validate(k, req.body)
  if (details.length) return fail(res, 400, 'VALIDATION_ERROR', 'Please fix the highlighted fields.', details)

  try {
    const params = k.fields.map((f) => values[f])
    const sets = k.fields.map((f, i) => `${f} = $${i + 1}`).join(', ')
    const { rows } = await db.query(
      `UPDATE ${k.table} SET ${sets} WHERE ${k.idCol} = $${params.length + 1} RETURNING *`,
      [...params, id]
    )
    if (!rows[0]) return fail(res, 404, 'NOT_FOUND', 'Record not found.')
    return res.json({ success: true, data: rows[0] })
  } catch (err) {
    return dbError(res, err, next)
  }
})

// Create a login (for someone who has none yet) or issue a new password
router.post('/:kind/:id/credentials', async (req, res, next) => {
  const k = req.kind
  const id = parseId(req, res)
  if (id === null) return undefined

  try {
    const person = await db.query(`SELECT ${k.idCol} FROM ${k.table} WHERE ${k.idCol} = $1`, [id])
    if (!person.rows[0]) return fail(res, 404, 'NOT_FOUND', 'Record not found.')

    const password = generatePassword()
    const hash = await bcrypt.hash(password, 10)
    const updated = await db.query(
      `UPDATE app_user SET password_hash = $1 WHERE ${k.fk} = $2 RETURNING login_id`,
      [hash, id]
    )

    let loginId
    if (updated.rows[0]) {
      loginId = updated.rows[0].login_id
    } else {
      loginId = `${k.prefix}${String(id).padStart(3, '0')}`
      await db.query(
        `INSERT INTO app_user (login_id, password_hash, role, ${k.fk}) VALUES ($1, $2, $3, $4)`,
        [loginId, hash, k.role, id]
      )
    }
    return res.json({ success: true, data: { credentials: { login_id: loginId, password } } })
  } catch (err) {
    return dbError(res, err, next)
  }
})

// Disable / enable a login
router.patch('/:kind/:id/active', async (req, res, next) => {
  const k = req.kind
  const id = parseId(req, res)
  if (id === null) return undefined
  if (typeof req.body?.is_active !== 'boolean') {
    return fail(res, 400, 'VALIDATION_ERROR', 'is_active must be true or false.')
  }
  try {
    const { rows } = await db.query(
      `UPDATE app_user SET is_active = $1 WHERE ${k.fk} = $2 RETURNING is_active`,
      [req.body.is_active, id]
    )
    if (!rows[0]) return fail(res, 404, 'NOT_FOUND', 'This person has no login yet.')
    return res.json({ success: true, data: rows[0] })
  } catch (err) {
    return next(err)
  }
})

// Delete the person (their login is removed with them)
router.delete('/:kind/:id', async (req, res, next) => {
  const k = req.kind
  const id = parseId(req, res)
  if (id === null) return undefined
  try {
    const { rows } = await db.query(
      `DELETE FROM ${k.table} WHERE ${k.idCol} = $1 RETURNING ${k.idCol}`,
      [id]
    )
    if (!rows[0]) return fail(res, 404, 'NOT_FOUND', 'Record not found.')
    return res.json({ success: true, data: { deleted: id } })
  } catch (err) {
    return dbError(res, err, next)
  }
})

export default router
