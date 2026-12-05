import pool from '../config/db.js'
import { subjectQueries as Q } from '../queries/index.js'
import { ok, created, firstOrNotFound } from '../utils/http.js'

export async function listSubjects(req, res) {
  const { rows } = await pool.query(Q.list.sql, [req.valid.q])
  ok(res, rows, { total: rows.length })
}
export async function getSubject(req, res) {
  ok(res, firstOrNotFound(await pool.query(Q.getById.sql, [req.params.id]), 'Subject'))
}
export async function createSubject(req, res) {
  const v = req.valid
  const { rows } = await pool.query(Q.insert.sql, [v.subject_code, v.subject_name])
  created(res, rows[0])
}
export async function updateSubject(req, res) {
  const v = req.valid
  const result = await pool.query(Q.update.sql, [req.params.id, v.subject_code, v.subject_name])
  ok(res, firstOrNotFound(result, 'Subject'))
}
export async function deleteSubject(req, res) {
  firstOrNotFound(await pool.query(Q.remove.sql, [req.params.id]), 'Subject')
  ok(res, { deleted: true, subject_id: Number(req.params.id) })
}
