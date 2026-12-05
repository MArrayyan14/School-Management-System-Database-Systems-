import pool from '../config/db.js'
import { sectionQueries as Q } from '../queries/index.js'
import { ok, created, firstOrNotFound } from '../utils/http.js'

export async function listSections(req, res) {
  const f = req.valid
  const { rows } = await pool.query(Q.list.sql, [f.academic_year, f.grade])
  ok(res, rows, { total: rows.length })
}

export async function getSection(req, res) {
  ok(res, firstOrNotFound(await pool.query(Q.getById.sql, [req.params.id]), 'Class section'))
}

export async function createSection(req, res) {
  const v = req.valid
  const { rows } = await pool.query(Q.insert.sql, [
    v.grade, v.section_name, v.academic_year, v.capacity, v.attendance_threshold,
  ])
  const full = await pool.query(Q.getById.sql, [rows[0].class_section_id])
  created(res, full.rows[0])
}

export async function updateSection(req, res) {
  const v = req.valid
  const result = await pool.query(Q.update.sql, [
    req.params.id, v.grade, v.section_name, v.academic_year, v.capacity, v.attendance_threshold,
  ])
  firstOrNotFound(result, 'Class section')
  ok(res, (await pool.query(Q.getById.sql, [req.params.id])).rows[0])
}

export async function deleteSection(req, res) {
  firstOrNotFound(await pool.query(Q.remove.sql, [req.params.id]), 'Class section')
  ok(res, { deleted: true, class_section_id: Number(req.params.id) })
}

export async function getSectionStudents(req, res) {
  firstOrNotFound(await pool.query(Q.getById.sql, [req.params.id]), 'Class section')
  const status = req.valid.status ?? 'Active'
  const { rows } = await pool.query(Q.students.sql, [req.params.id, status === 'All' ? null : status])
  ok(res, rows, { total: rows.length })
}
