import pool, { withTransaction } from '../config/db.js'
import { resultQueries as Q } from '../queries/index.js'
import { ok, firstOrNotFound, getPagination, pageResult, badRequest } from '../utils/http.js'

export async function listResults(req, res) {
  const f = req.valid
  const pg = getPagination(f)
  const { rows } = await pool.query(Q.list.sql, [
    f.assessment_id, f.student_id, f.class_section_id, f.subject_id, pg.limit, pg.offset,
  ])
  const { data, meta } = pageResult(rows, pg)
  ok(res, data, meta)
}

// Stored procedure save_academic_result = INSERT ... ON CONFLICT DO UPDATE (upsert).
// The trigger validate_academic_result runs on the insert/update inside it.
export async function saveResult(req, res) {
  const v = req.valid
  await pool.query(Q.save.sql, [v.enrollment_id, v.assessment_id, v.obtained_marks, v.remarks])
  const { rows } = await pool.query(Q.getByKey.sql, [v.enrollment_id, v.assessment_id])
  ok(res, rows[0])
}

/** Save a whole mark sheet atomically: all rows are saved or none. */
export async function saveResultsBulk(req, res) {
  const { assessment_id, results } = req.valid
  const ids = results.map((r) => r.enrollment_id)
  if (new Set(ids).size !== ids.length) throw badRequest('Duplicate enrollment_id in results')

  await withTransaction(async (client) => {
    for (const [index, r] of results.entries()) {
      try {
        await client.query(Q.save.sql, [r.enrollment_id, assessment_id, r.obtained_marks, r.remarks])
      } catch (error) {
        error.context = { index, enrollment_id: r.enrollment_id }
        throw error
      }
    }
  })
  ok(res, { assessment_id, saved: results.length })
}

export async function deleteResult(req, res) {
  firstOrNotFound(await pool.query(Q.remove.sql, [req.params.id]), 'Result')
  ok(res, { deleted: true, result_id: Number(req.params.id) })
}
