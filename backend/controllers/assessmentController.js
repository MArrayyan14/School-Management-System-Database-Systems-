import pool from '../config/db.js'
import { assessmentQueries as Q } from '../queries/index.js'
import { ok, created, firstOrNotFound } from '../utils/http.js'

const fetchAssessment = async (id) =>
  firstOrNotFound(await pool.query(Q.getById.sql, [id]), 'Assessment')

export async function listAssessments(req, res) {
  const f = req.valid
  const { rows } = await pool.query(Q.list.sql, [
    f.class_section_id, f.subject_id, f.teacher_id, f.academic_year, f.assessment_type,
  ])
  ok(res, rows, { total: rows.length })
}

export async function getAssessment(req, res) {
  ok(res, await fetchAssessment(req.params.id))
}

export async function createAssessment(req, res) {
  const v = req.valid
  const { rows } = await pool.query(Q.insert.sql, [
    v.class_section_id, v.subject_id, v.teacher_id, v.assessment_name,
    v.assessment_type, v.assessment_date, v.total_marks,
  ])
  created(res, await fetchAssessment(rows[0].assessment_id))
}

export async function updateAssessment(req, res) {
  const v = req.valid
  const result = await pool.query(Q.update.sql, [
    req.params.id, v.class_section_id, v.subject_id, v.teacher_id, v.assessment_name,
    v.assessment_type, v.assessment_date, v.total_marks,
  ])
  firstOrNotFound(result, 'Assessment')
  ok(res, await fetchAssessment(req.params.id))
}

export async function deleteAssessment(req, res) {
  firstOrNotFound(await pool.query(Q.remove.sql, [req.params.id]), 'Assessment')
  ok(res, { deleted: true, assessment_id: Number(req.params.id) })
}

/** Mark-entry sheet for one assessment */
export async function getMarkSheet(req, res) {
  const assessment = await fetchAssessment(req.params.id)
  const { rows } = await pool.query(Q.markSheet.sql, [req.params.id])
  ok(res, { assessment, students: rows })
}
