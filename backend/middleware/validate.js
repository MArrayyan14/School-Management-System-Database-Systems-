import { AppError } from '../utils/http.js'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isValidDate(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false
  const d = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}

function toNumber(value) {
  if (typeof value === 'number') return value
  if (typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value.trim())) {
    return Number(value)
  }
  return NaN
}

/**
 * Validates `input` against `schema`.
 * Rule options: type (string|int|number|date|enum|boolean|dateArray|array),
 * required, max, min, exclusiveMin, maxLen, pattern, patternMessage,
 * values (enum), items (array of objects), maxItems.
 * Missing optional fields come back as null so they can be passed straight
 * to the parameterised SQL.
 */
export function validateObject(input, schema, prefix = '') {
  const errors = []
  const value = {}
  const src = input && typeof input === 'object' ? input : {}

  for (const [field, rule] of Object.entries(schema)) {
    const label = `${prefix}${field}`
    let v = src[field]

    const missing =
      v === undefined || v === null || (typeof v === 'string' && v.trim() === '')

    if (missing) {
      if (rule.required) errors.push({ field: label, message: `${field} is required` })
      value[field] = null
      continue
    }

    const fail = (message) => errors.push({ field: label, message })

    switch (rule.type) {
      case 'string': {
        if (typeof v !== 'string') { fail(`${field} must be a string`); break }
        v = v.trim()
        if (rule.maxLen && v.length > rule.maxLen) fail(`${field} must be at most ${rule.maxLen} characters`)
        else if (rule.email && !EMAIL_RE.test(v)) fail(`${field} must be a valid email address`)
        else if (rule.pattern && !rule.pattern.test(v)) fail(rule.patternMessage || `${field} has an invalid format`)
        value[field] = v
        break
      }
      case 'int': {
        const n = toNumber(v)
        if (!Number.isSafeInteger(n)) fail(`${field} must be an integer`)
        else if (rule.min !== undefined && n < rule.min) fail(`${field} must be at least ${rule.min}`)
        else if (rule.max !== undefined && n > rule.max) fail(`${field} must be at most ${rule.max}`)
        else value[field] = n
        break
      }
      case 'number': {
        const n = toNumber(v)
        if (!Number.isFinite(n)) fail(`${field} must be a number`)
        else if (rule.min !== undefined && n < rule.min) fail(`${field} must be at least ${rule.min}`)
        else if (rule.exclusiveMin !== undefined && n <= rule.exclusiveMin) fail(`${field} must be greater than ${rule.exclusiveMin}`)
        else if (rule.max !== undefined && n > rule.max) fail(`${field} must be at most ${rule.max}`)
        else value[field] = n
        break
      }
      case 'date': {
        if (!isValidDate(v)) fail(`${field} must be a valid date in YYYY-MM-DD format`)
        else value[field] = v
        break
      }
      case 'enum': {
        if (!rule.values.includes(v)) fail(`${field} must be one of: ${rule.values.join(', ')}`)
        else value[field] = v
        break
      }
      case 'boolean': {
        if (v === true || v === 'true') value[field] = true
        else if (v === false || v === 'false') value[field] = false
        else fail(`${field} must be true or false`)
        break
      }
      case 'dateArray': {
        if (!Array.isArray(v) || !v.every(isValidDate)) fail(`${field} must be an array of YYYY-MM-DD dates`)
        else value[field] = v
        break
      }
      case 'array': {
        const max = rule.maxItems ?? 500
        if (!Array.isArray(v) || v.length === 0) { fail(`${field} must be a non-empty array`); break }
        if (v.length > max) { fail(`${field} may contain at most ${max} items`); break }
        value[field] = []
        v.forEach((item, i) => {
          const sub = validateObject(item, rule.items, `${label}[${i}].`)
          errors.push(...sub.errors)
          value[field].push(sub.value)
        })
        break
      }
      default:
        value[field] = v
    }
    if (value[field] === undefined) value[field] = null
  }
  return { value, errors }
}

const run = (source, schema) => (req, res, next) => {
  const { value, errors } = validateObject(req[source], schema)
  if (errors.length > 0) {
    return next(new AppError(400, 'VALIDATION_ERROR', 'Validation failed', errors))
  }
  req.valid = value
  next()
}

/** Validates req.body, result is placed on req.valid */
export const validateBody = (schema) => run('body', schema)
/** Validates req.query, result is placed on req.valid */
export const validateQuery = (schema) => run('query', schema)

/** Ensures a :param is a positive integer. */
export const idParam = (name = 'id') => (req, res, next) => {
  const raw = req.params[name]
  if (!/^\d{1,15}$/.test(raw) || Number(raw) < 1) {
    return next(new AppError(400, 'VALIDATION_ERROR', `${name} must be a positive integer`))
  }
  next()
}

// Reusable query fragments
export const pagingSchema = {
  page: { type: 'int', min: 1 },
  limit: { type: 'int', min: 1, max: 100 },
}
export const ACADEMIC_YEAR_RULE = {
  type: 'string',
  maxLen: 20,
  pattern: /^\d{4}-\d{2,4}$/,
  patternMessage: 'academic_year must look like 2026-27',
}
