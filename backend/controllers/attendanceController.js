import pool, { withTransaction } from '../config/db.js'
import { attendanceQueries as Q, sectionQueries } from '../queries/index.js'
import {
  ok, created, firstOrNotFound, getPagination, pageResult, badRequest, AppError,
} from '../utils/http.js'

/** Daily sheet for a section: roster + whether the date is a school day */
export async function getRoster(req, res) {
  const { class_section_id, date } = req.valid
  const section = firstOrNotFound(
    await pool.query(sectionQueries.getById.sql, [class_section_id]), 'Class section')
  const [day, roster] = await Promise.all([
    pool.query(Q.schoolDay.sql, [class_section_id, date]),
    pool.query(Q.roster.sql, [class_section_id, date]),
  ])
  const dayRow = day.rows[0] ?? null
  ok(res, {
    class_section: section,
    date,
    school_day: dayRow, // null = date is not in the calendar -> attendance cannot be marked
    can_mark: Boolean(dayRow?.is_instructional),
    students: roster.rows,
  })
}

export async function listAttendance(req, res) {
  const f = req.valid
  const pg = getPagination(f)
  const { rows } = await pool.query(Q.list.sql, [
    f.enrollment_id, f.class_section_id, f.from, f.to, f.status, pg.limit, pg.offset,
  ])
  const { data, meta } = pageResult(rows, pg)
  ok(res, data, meta)
}

// Stored procedure record_attendance + trigger validate_attendance_day
export async function recordAttendance(req, res) {
  const v = req.valid
  await pool.query(Q.record.sql, [
    v.enrollment_id, v.attendance_date, v.status, v.marked_by_teacher_id, v.remarks,
  ])
  const { rows } = await pool.query(Q.getByKey.sql, [v.enrollment_id, v.attendance_date])
  created(res, rows[0])
}

/**
 * Save a whole class sheet in one transaction.
 * Existing entries for that date are updated (ATT-07), new ones are created
 * through the record_attendance procedure (ATT-04). All or nothing.
 */
export async function recordAttendanceBulk(req, res) {
  const { class_section_id, attendance_date, marked_by_teacher_id, records } = req.valid
  const ids = records.map((r) => r.enrollment_id)
  if (new Set(ids).size !== ids.length) throw badRequest('Duplicate enrollment_id in records')

  const summary = await withTransaction(async (client) => {
    const valid = await client.query(Q.activeInSection.sql, [class_section_id, ids])
    if (valid.rowCount !== ids.length) {
      const good = new Set(valid.rows.map((r) => r.enrollment_id))
      throw new AppError(422, 'INVALID_ENROLLMENTS',
        'Some enrollments are not Active in this class section',
        { invalid_enrollment_ids: ids.filter((id) => !good.has(id)) })
    }

    let inserted = 0
    let updated = 0
    for (const [index, r] of records.entries()) {
      try {
        const upd = await client.query(Q.updateByDate.sql, [
          r.enrollment_id, attendance_date, r.status, r.remarks, marked_by_teacher_id,
        ])
        if (upd.rowCount === 0) {
          await client.query(Q.record.sql, [
            r.enrollment_id, attendance_date, r.status, marked_by_teacher_id, r.remarks,
          ])
          inserted++
        } else {
          updated++
        }
      } catch (error) {
        error.context = { index, enrollment_id: r.enrollment_id }
        throw error
      }
    }
    return { inserted, updated }
  })

  ok(res, { class_section_id, attendance_date, total: records.length, ...summary })
}

export async function updateAttendance(req, res) {
  const v = req.valid
  const result = await pool.query(Q.update.sql, [
    req.params.id, v.status, v.remarks, v.marked_by_teacher_id,
  ])
  ok(res, firstOrNotFound(result, 'Attendance record'))
}

export async function deleteAttendance(req, res) {
  firstOrNotFound(await pool.query(Q.remove.sql, [req.params.id]), 'Attendance record')
  ok(res, { deleted: true, attendance_id: Number(req.params.id) })
}
