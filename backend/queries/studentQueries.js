// Student queries. Every query: id, page (UI page that triggers it), endpoint, purpose, sql.

// Shared fragment: the student's "current" enrollment = the Active one if any,
// otherwise their most recent one.
const CURRENT_ENROLLMENT = `
LEFT JOIN LATERAL (
    SELECT e.enrollment_id, e.class_section_id, e.status,
           cs.grade, cs.section_name, cs.academic_year
    FROM enrollment e
    JOIN class_section cs ON cs.class_section_id = e.class_section_id
    WHERE e.student_id = s.student_id
    ORDER BY (e.status = 'Active') DESC, e.enrollment_date DESC, e.enrollment_id DESC
    LIMIT 1
) cur ON TRUE`

const STUDENT_COLUMNS = `
    s.student_id, s.registration_no, s.first_name, s.last_name,
    s.date_of_birth, s.gender, s.admission_date,
    s.guardian_name, s.guardian_contact,
    cur.enrollment_id    AS current_enrollment_id,
    cur.class_section_id AS current_class_section_id,
    cur.grade, cur.section_name, cur.academic_year,
    cur.status           AS enrollment_status`

export const studentQueries = {
  list: {
    id: 'STU-01',
    page: 'Students',
    endpoint: 'GET /api/students',
    purpose: 'Paginated student directory with search (name / registration no.), optional filter by current class section and enrollment status, and sorting.',
    sql: `SELECT ${STUDENT_COLUMNS},
       COUNT(*) OVER() AS total_count
FROM student s${CURRENT_ENROLLMENT}
WHERE ($1::text IS NULL
       OR s.registration_no ILIKE '%' || $1::text || '%'
       OR s.first_name ILIKE '%' || $1::text || '%'
       OR s.last_name ILIKE '%' || $1::text || '%'
       OR (s.first_name || ' ' || s.last_name) ILIKE '%' || $1::text || '%')
  AND ($2::bigint IS NULL OR cur.class_section_id = $2::bigint)
  AND ($3::text IS NULL OR cur.status = $3::text)
ORDER BY CASE WHEN $4::text = 'recent' THEN s.student_id END DESC NULLS LAST,
         CASE WHEN $4::text = 'name' THEN s.first_name END ASC,
         CASE WHEN $4::text = 'name' THEN s.last_name END ASC,
         s.registration_no ASC
LIMIT $5 OFFSET $6`,
  },
  getById: {
    id: 'STU-02',
    page: 'Students',
    endpoint: 'GET /api/students/:id',
    purpose: 'Fetch one student together with their current enrollment (profile page).',
    sql: `SELECT ${STUDENT_COLUMNS}
FROM student s${CURRENT_ENROLLMENT}
WHERE s.student_id = $1`,
  },
  insert: {
    id: 'STU-03',
    page: 'Students',
    endpoint: 'POST /api/students',
    purpose: 'Register a new student. admission_date defaults to today.',
    sql: `INSERT INTO student (registration_no, first_name, last_name, date_of_birth,
                     gender, admission_date, guardian_name, guardian_contact)
VALUES ($1, $2, $3, $4, $5, COALESCE($6::date, CURRENT_DATE), $7, $8)
RETURNING *`,
  },
  update: {
    id: 'STU-04',
    page: 'Students',
    endpoint: 'PUT /api/students/:id',
    purpose: 'Edit a student record.',
    sql: `UPDATE student
SET registration_no  = $2,
    first_name       = $3,
    last_name        = $4,
    date_of_birth    = $5,
    gender           = $6,
    admission_date   = COALESCE($7::date, admission_date),
    guardian_name    = $8,
    guardian_contact = $9
WHERE student_id = $1
RETURNING *`,
  },
  remove: {
    id: 'STU-05',
    page: 'Students',
    endpoint: 'DELETE /api/students/:id',
    purpose: 'Delete a student. Rejected by the ON DELETE RESTRICT foreign keys if the student has enrollments.',
    sql: `DELETE FROM student
WHERE student_id = $1
RETURNING student_id`,
  },
  enrollments: {
    id: 'STU-06',
    page: 'Students',
    endpoint: 'GET /api/students/:id/enrollments',
    purpose: 'Full enrollment history of a student (one row per class section / year).',
    sql: `SELECT e.enrollment_id, e.class_section_id, cs.grade, cs.section_name,
       cs.academic_year, e.enrollment_date, e.status,
       e.parent_contact_status, e.parent_contact_date
FROM enrollment e
JOIN class_section cs ON cs.class_section_id = e.class_section_id
WHERE e.student_id = $1
ORDER BY e.enrollment_date DESC, e.enrollment_id DESC`,
  },
  attendanceSummary: {
    id: 'STU-07',
    page: 'Students',
    endpoint: 'GET /api/students/:id/attendance',
    purpose: 'Attendance percentage of a student per enrollment, read from the vw_student_attendance view.',
    sql: `SELECT *
FROM vw_student_attendance
WHERE student_id = $1
ORDER BY academic_year DESC`,
  },
  academicHistory: {
    id: 'STU-08',
    page: 'Students',
    endpoint: 'GET /api/students/:id/results',
    purpose: 'All assessment results of a student, read from the vw_student_academic_history view, with the percentage scored.',
    sql: `SELECT h.*,
       ROUND(100.0 * h.obtained_marks / h.total_marks, 2) AS percentage
FROM vw_student_academic_history h
WHERE h.registration_no = (SELECT registration_no FROM student WHERE student_id = $1)
ORDER BY h.academic_year DESC, h.assessment_date DESC, h.subject_name`,
  },
}
