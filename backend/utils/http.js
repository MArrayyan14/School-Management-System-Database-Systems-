// Small helpers shared by all controllers.

export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

export const badRequest = (message, details) =>
  new AppError(400, 'VALIDATION_ERROR', message, details)

export const notFound = (what) =>
  new AppError(404, 'NOT_FOUND', `${what} not found`)

export const ok = (res, data, meta) =>
  res.status(200).json(meta ? { success: true, data, meta } : { success: true, data })

export const created = (res, data) =>
  res.status(201).json({ success: true, data })

/** Returns the first row or throws 404. */
export function firstOrNotFound(result, what) {
  if (result.rowCount === 0) throw notFound(what)
  return result.rows[0]
}

/** Reads ?page & ?limit (already validated) and returns SQL LIMIT/OFFSET. */
export function getPagination(filters) {
  const page = filters.page ?? 1
  const limit = filters.limit ?? 20
  return { page, limit, offset: (page - 1) * limit }
}

/**
 * Paginated SQL queries select `COUNT(*) OVER() AS total_count`.
 * This strips that column from the rows and builds the `meta` block.
 */
export function pageResult(rows, { page, limit }) {
  const total = rows.length > 0 ? rows[0].total_count : 0
  const data = rows.map(({ total_count, ...row }) => row)
  return {
    data,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  }
}
