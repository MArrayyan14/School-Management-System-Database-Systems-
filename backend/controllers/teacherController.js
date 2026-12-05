import pool from '../config/db.js'
import { teacherQueries as Q } from '../queries/index.js'
import { ok, created, firstOrNotFound } from '../utils/http.js'

export async function listTeachers(req, res) {
  const { rows } = await pool.query(Q.list.sql, [req.valid.q])
  ok(res, rows, { total: rows.length })
}
export async function getTeacher(req, res) {
  ok(res, firstOrNotFound(await pool.query(Q.getById.sql, [req.params.id]), 'Teacher'))
}
export async function createTeacher(req, res) {
  const v = req.valid
  const { rows } = await pool.query(Q.insert.sql, [v.first_name, v.last_name, v.email, v.contact_number])
  created(res, rows[0])
}
export async function updateTeacher(req, res) {
  const v = req.valid
  const result = await pool.query(Q.update.sql, [req.params.id, v.first_name, v.last_name, v.email, v.contact_number])
  ok(res, firstOrNotFound(result, 'Teacher'))
}
export async function deleteTeacher(req, res) {
  firstOrNotFound(await pool.query(Q.remove.sql, [req.params.id]), 'Teacher')
  ok(res, { deleted: true, teacher_id: Number(req.params.id) })
}
