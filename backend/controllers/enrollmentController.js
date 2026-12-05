import pool from '../config/db.js'
import { enrollmentQueries as Q } from '../queries/index.js'
import { ok, created, firstOrNotFound, getPagination, pageResult } from '../utils/http.js'

const fetchEnrollment = async (id) =>
  firstOrNotFound(await pool.query(Q.getById.sql, [id]), 'Enrollment')

export async function listEnrollments(req, res) {
  const f = req.valid
  const pg = getPagination(f)
  const { rows } = await pool.query(Q.list.sql, [
    f.student_id, f.class_section_id, f.status, f.academic_year,
    f.parent_contact_status, pg.limit, pg.offset,
  ])
  const { data, meta } = pageResult(rows, pg)
  ok(res, data, meta)
}

export async function getEnrollment(req, res) {
  ok(res, await fetchEnrollment(req.params.id))
}

// The capacity trigger (trg_validate_enrollment_capacity) runs inside this INSERT.
export async function createEnrollment(req, res) {
  const v = req.valid
  const { rows } = await pool.query(Q.insert.sql, [v.student_id, v.class_section_id, v.enrollment_date])
  created(res, await fetchEnrollment(rows[0].enrollment_id))
}

export async function updateEnrollmentStatus(req, res) {
  firstOrNotFound(await pool.query(Q.updateStatus.sql, [req.params.id, req.valid.status]), 'Enrollment')
  ok(res, await fetchEnrollment(req.params.id))
}

export async function updateParentContact(req, res) {
  const v = req.valid
  const result = await pool.query(Q.updateParentContact.sql, [
    req.params.id, v.parent_contact_status, v.parent_contact_date,
  ])
  firstOrNotFound(result, 'Enrollment')
  ok(res, await fetchEnrollment(req.params.id))
}

// Calls the stored procedure promote_student(student, new_section, date)
export async function promoteStudent(req, res) {
  const v = req.valid
  await pool.query(Q.promote.sql, [v.student_id, v.new_class_section_id, v.enrollment_date])
  const { rows } = await pool.query(Q.activeOfStudent.sql, [v.student_id])
  created(res, rows[0])
}

export async function deleteEnrollment(req, res) {
  firstOrNotFound(await pool.query(Q.remove.sql, [req.params.id]), 'Enrollment')
  ok(res, { deleted: true, enrollment_id: Number(req.params.id) })
}
