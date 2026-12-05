import pool from '../config/db.js'
import { dashboardQueries as Q, schoolDayQueries } from '../queries/index.js'
import { ok } from '../utils/http.js'

/** Everything the dashboard page needs in one call. */
export async function getDashboard(req, res) {
  const year =
    req.valid.academic_year ??
    (await pool.query(schoolDayQueries.currentYear.sql)).rows[0].academic_year

  const [counts, rate, low, missing, recent] = await Promise.all([
    pool.query(Q.counts.sql, [year]),
    pool.query(Q.attendanceRate.sql, [year]),
    pool.query(Q.lowAttendance.sql, [year]),
    pool.query(Q.missingAttendance.sql),
    pool.query(Q.recentStudents.sql),
  ])

  ok(res, {
    academic_year: year,
    stats: { ...counts.rows[0], attendance_rate: rate.rows[0].attendance_rate },
    low_attendance: {
      count: low.rows[0]?.total_count ?? 0,
      students: low.rows.map(({ total_count, ...row }) => row),
    },
    missing_attendance: missing.rows[0],
    recent_students: recent.rows,
  })
}
