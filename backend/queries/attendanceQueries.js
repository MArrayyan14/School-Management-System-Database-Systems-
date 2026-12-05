export const attendanceQueries = {
  roster: {
    id: 'ATT-01',
    page: 'Attendance',
    endpoint: 'GET /api/attendance/roster',
    purpose: 'Daily attendance sheet: all Active students of a section for one date, with the status already recorded (NULL = not yet marked).',
    sql: `SELECT e.enrollment_id, s.student_id, s.registration_no, s.first_name, s.last_name,
       a.attendance_id, a.status, a.remarks, a.marked_by_teacher_id, a.marked_at
FROM enrollment e
JOIN student s ON s.student_id = e.student_id
LEFT JOIN attendance a
       ON a.enrollment_id = e.enrollment_id
      AND a.attendance_date = $2::date
WHERE e.class_section_id = $1
  AND e.status = 'Active'
ORDER BY s.registration_no`,
  },
  schoolDay: {
    id: 'ATT-02',
    page: 'Attendance',
    endpoint: 'GET /api/attendance/roster',
    purpose: 'Tell the UI whether the chosen date is an instructional day for the section\'s academic year (attendance can only be marked on those days).',
    sql: `SELECT sd.school_date, sd.is_instructional, sd.description
FROM class_section cs
JOIN school_day sd ON sd.academic_year = cs.academic_year
WHERE cs.class_section_id = $1
  AND sd.school_date = $2::date`,
  },
  list: {
    id: 'ATT-03',
    page: 'Attendance',
    endpoint: 'GET /api/attendance',
    purpose: 'Paginated attendance history with filters: enrollment, section, date range, status.',
    sql: `SELECT a.attendance_id, a.enrollment_id,
       s.student_id, s.registration_no, s.first_name, s.last_name,
       cs.grade, cs.section_name,
       a.attendance_date, a.status,
       a.marked_by_teacher_id, t.first_name || ' ' || t.last_name AS marked_by,
       a.marked_at, a.remarks,
       COUNT(*) OVER() AS total_count
FROM attendance a
JOIN enrollment e     ON e.enrollment_id = a.enrollment_id
JOIN student s        ON s.student_id = e.student_id
JOIN class_section cs ON cs.class_section_id = e.class_section_id
JOIN teacher t        ON t.teacher_id = a.marked_by_teacher_id
WHERE ($1::bigint IS NULL OR a.enrollment_id = $1::bigint)
  AND ($2::bigint IS NULL OR e.class_section_id = $2::bigint)
  AND ($3::date   IS NULL OR a.attendance_date >= $3::date)
  AND ($4::date   IS NULL OR a.attendance_date <= $4::date)
  AND ($5::text   IS NULL OR a.status = $5::text)
ORDER BY a.attendance_date DESC, s.registration_no
LIMIT $6 OFFSET $7`,
  },
  record: {
    id: 'ATT-04',
    page: 'Attendance',
    endpoint: 'POST /api/attendance  |  POST /api/attendance/bulk',
    purpose: 'Record one attendance entry by calling the stored procedure record_attendance. The trigger trg_validate_attendance_day rejects non-instructional days.',
    uses: 'PROCEDURE record_attendance + TRIGGER trg_validate_attendance_day',
    sql: `CALL record_attendance($1::bigint, $2::date, $3::varchar, $4::bigint, $5::text)`,
  },
  getByKey: {
    id: 'ATT-05',
    page: 'Attendance',
    endpoint: 'POST /api/attendance',
    purpose: 'Read back the attendance row just recorded.',
    sql: `SELECT attendance_id, enrollment_id, attendance_date, status,
       marked_by_teacher_id, marked_at, remarks
FROM attendance
WHERE enrollment_id = $1 AND attendance_date = $2::date`,
  },
  update: {
    id: 'ATT-06',
    page: 'Attendance',
    endpoint: 'PUT /api/attendance/:id',
    purpose: 'Correct an attendance entry (status / remarks). The same date-validation trigger fires on UPDATE.',
    uses: 'TRIGGER trg_validate_attendance_day',
    sql: `UPDATE attendance
SET status = $2, remarks = $3, marked_by_teacher_id = $4,
    marked_at = CURRENT_TIMESTAMP
WHERE attendance_id = $1
RETURNING attendance_id, enrollment_id, attendance_date, status,
          marked_by_teacher_id, marked_at, remarks`,
  },
  updateByDate: {
    id: 'ATT-07',
    page: 'Attendance',
    endpoint: 'POST /api/attendance/bulk',
    purpose: 'Bulk save, step 1: if attendance already exists for the student and date, update it (so a teacher can re-submit the sheet).',
    uses: 'TRIGGER trg_validate_attendance_day',
    sql: `UPDATE attendance
SET status = $3, remarks = $4, marked_by_teacher_id = $5,
    marked_at = CURRENT_TIMESTAMP
WHERE enrollment_id = $1 AND attendance_date = $2::date
RETURNING attendance_id`,
  },
  activeInSection: {
    id: 'ATT-08',
    page: 'Attendance',
    endpoint: 'POST /api/attendance/bulk',
    purpose: 'Bulk save guard: confirm every submitted enrollment is Active in the chosen section.',
    sql: `SELECT enrollment_id
FROM enrollment
WHERE class_section_id = $1
  AND status = 'Active'
  AND enrollment_id = ANY($2::bigint[])`,
  },
  remove: {
    id: 'ATT-09',
    page: 'Attendance',
    endpoint: 'DELETE /api/attendance/:id',
    purpose: 'Delete an attendance entry.',
    sql: `DELETE FROM attendance
WHERE attendance_id = $1
RETURNING attendance_id`,
  },
}
