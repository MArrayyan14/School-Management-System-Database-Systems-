import pool from '../config/db.js'
import { schoolDayQueries as Q } from '../queries/index.js'
import { ok, created, firstOrNotFound, badRequest, AppError } from '../utils/http.js'

export async function academicYears(req, res) {
  const [current, years] = await Promise.all([
    pool.query(Q.currentYear.sql),
    pool.query(Q.years.sql),
  ])
  ok(res, {
    current: current.rows[0].academic_year,
    years: years.rows.map((r) => r.academic_year),
  })
}

export async function listDays(req, res) {
  const f = req.valid
  const { rows } = await pool.query(Q.list.sql, [f.academic_year, f.from, f.to, f.is_instructional])
  ok(res, rows, { total: rows.length })
}

export async function createDay(req, res) {
  const v = req.valid
  const { rows } = await pool.query(Q.insert.sql, [
    v.academic_year, v.school_date, v.is_instructional, v.description,
  ])
  created(res, rows[0])
}

export async function generateDays(req, res) {
  const v = req.valid
  const span = (Date.parse(v.end_date) - Date.parse(v.start_date)) / 86_400_000 + 1
  if (span < 1) throw badRequest('end_date must be on or after start_date')
  if (span > 400) throw badRequest('A range can cover at most 400 days')
  const result = await pool.query(Q.generate.sql, [
    v.academic_year, v.start_date, v.end_date, v.holidays ?? [],
  ])
  created(res, { requested_days: span, created: result.rowCount, skipped_existing: span - result.rowCount })
}

export async function updateDay(req, res) {
  const v = req.valid
  firstOrNotFound(await pool.query(Q.getById.sql, [req.params.id]), 'School day')
  const result = await pool.query(Q.update.sql, [req.params.id, v.is_instructional, v.description])
  if (result.rowCount === 0) {
    throw new AppError(409, 'IN_USE', 'Attendance is already recorded on this day, so it cannot be made non-instructional')
  }
  ok(res, result.rows[0])
}

export async function deleteDay(req, res) {
  firstOrNotFound(await pool.query(Q.getById.sql, [req.params.id]), 'School day')
  const result = await pool.query(Q.remove.sql, [req.params.id])
  if (result.rowCount === 0) {
    throw new AppError(409, 'IN_USE', 'Attendance is already recorded on this day, so it cannot be deleted')
  }
  ok(res, { deleted: true, school_day_id: Number(req.params.id) })
}
