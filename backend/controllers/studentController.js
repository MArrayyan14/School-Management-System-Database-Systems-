import pool from '../config/db.js'
import { studentQueries as Q } from '../queries/index.js'
import { ok, created, firstOrNotFound, getPagination, pageResult } from '../utils/http.js'

const requireStudent = async (id) =>
  firstOrNotFound(await pool.query(Q.getById.sql, [id]), 'Student')

export async function listStudents(req, res) {
  const f = req.valid
  const pg = getPagination(f)
  const { rows } = await pool.query(Q.list.sql, [
    f.q, f.class_section_id, f.enrollment_status, f.sort ?? 'name', pg.limit, pg.offset,
  ])
  const { data, meta } = pageResult(rows, pg)
  ok(res, data, meta)
}

export async function getStudent(req, res) {
  ok(res, await requireStudent(req.params.id))
}

export async function createStudent(req, res) {
  const v = req.valid
  const { rows } = await pool.query(Q.insert.sql, [
    v.registration_no, v.first_name, v.last_name, v.date_of_birth,
    v.gender, v.admission_date, v.guardian_name, v.guardian_contact,
  ])
  created(res, rows[0])
}

export async function updateStudent(req, res) {
  const v = req.valid
  const result = await pool.query(Q.update.sql, [
    req.params.id, v.registration_no, v.first_name, v.last_name, v.date_of_birth,
    v.gender, v.admission_date, v.guardian_name, v.guardian_contact,
  ])
  ok(res, firstOrNotFound(result, 'Student'))
}

export async function deleteStudent(req, res) {
  const result = await pool.query(Q.remove.sql, [req.params.id])
  firstOrNotFound(result, 'Student')
  ok(res, { deleted: true, student_id: Number(req.params.id) })
}

export async function getStudentEnrollments(req, res) {
  await requireStudent(req.params.id)
  const { rows } = await pool.query(Q.enrollments.sql, [req.params.id])
  ok(res, rows)
}

export async function getStudentAttendance(req, res) {
  await requireStudent(req.params.id)
  const { rows } = await pool.query(Q.attendanceSummary.sql, [req.params.id])
  ok(res, rows)
}

export async function getStudentResults(req, res) {
  await requireStudent(req.params.id)
  const { rows } = await pool.query(Q.academicHistory.sql, [req.params.id])
  ok(res, rows)
}
