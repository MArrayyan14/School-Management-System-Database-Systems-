import pool from '../config/db.js'
import { reportQueries as Q } from '../queries/index.js'
import { ok, getPagination, pageResult } from '../utils/http.js'

const list = (query, pick) => async (req, res) => {
  const { rows } = await pool.query(query.sql, pick(req.valid))
  ok(res, rows, { total: rows.length })
}

export const attendanceSummary = list(Q.attendanceSummary, (f) =>
  [f.academic_year, f.grade, f.section_name, f.registration_no, f.enrollment_status])

export const sectionAttendance = list(Q.sectionAttendance, (f) => [f.academic_year])

export const lowAttendance = list(Q.lowAttendance, (f) =>
  [f.academic_year, f.grade, f.section_name])

export const academicHistory = list(Q.academicHistory, (f) =>
  [f.registration_no, f.academic_year])

export const assessmentPerformance = list(Q.assessmentPerformance, (f) =>
  [f.academic_year, f.class_section_id])

export async function missingAttendance(req, res) {
  const f = req.valid
  const pg = getPagination(f)
  const { rows } = await pool.query(Q.missingAttendance.sql, [
    f.grade, f.section_name, f.from, f.to, pg.limit, pg.offset,
  ])
  const { data, meta } = pageResult(rows, pg)
  ok(res, data, meta)
}
