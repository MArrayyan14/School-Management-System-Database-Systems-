const SECTION_SELECT = `SELECT cs.class_section_id, cs.grade, cs.section_name, cs.academic_year,
       cs.capacity, cs.attendance_threshold,
       COUNT(e.enrollment_id) FILTER (WHERE e.status = 'Active') AS enrolled_count,
       cs.capacity - COUNT(e.enrollment_id) FILTER (WHERE e.status = 'Active') AS seats_available
FROM class_section cs
LEFT JOIN enrollment e ON e.class_section_id = cs.class_section_id`

export const sectionQueries = {
  list: {
    id: 'SEC-01',
    page: 'Class Sections',
    endpoint: 'GET /api/class-sections',
    purpose: 'List class sections with live enrolled count and free seats; filter by academic year and grade.',
    sql: `${SECTION_SELECT}
WHERE ($1::text IS NULL OR cs.academic_year = $1::text)
  AND ($2::text IS NULL OR cs.grade = $2::text)
GROUP BY cs.class_section_id
ORDER BY cs.academic_year DESC,
         NULLIF(regexp_replace(cs.grade, '\\D', '', 'g'), '')::int,
         cs.grade, cs.section_name`,
  },
  getById: {
    id: 'SEC-02',
    page: 'Class Sections',
    endpoint: 'GET /api/class-sections/:id',
    purpose: 'Fetch one class section with enrolled count and free seats.',
    sql: `${SECTION_SELECT}
WHERE cs.class_section_id = $1
GROUP BY cs.class_section_id`,
  },
  insert: {
    id: 'SEC-03',
    page: 'Class Sections',
    endpoint: 'POST /api/class-sections',
    purpose: 'Create a class section. attendance_threshold defaults to 85%.',
    sql: `INSERT INTO class_section (grade, section_name, academic_year, capacity, attendance_threshold)
VALUES ($1, $2, $3, $4, COALESCE($5::numeric, 85.00))
RETURNING *`,
  },
  update: {
    id: 'SEC-04',
    page: 'Class Sections',
    endpoint: 'PUT /api/class-sections/:id',
    purpose: 'Edit a class section (capacity, attendance threshold ...).',
    sql: `UPDATE class_section
SET grade                = $2,
    section_name         = $3,
    academic_year        = $4,
    capacity             = $5,
    attendance_threshold = COALESCE($6::numeric, attendance_threshold)
WHERE class_section_id = $1
RETURNING *`,
  },
  remove: {
    id: 'SEC-05',
    page: 'Class Sections',
    endpoint: 'DELETE /api/class-sections/:id',
    purpose: 'Delete a class section (blocked while enrollments / assessments reference it).',
    sql: `DELETE FROM class_section
WHERE class_section_id = $1
RETURNING class_section_id`,
  },
  students: {
    id: 'SEC-06',
    page: 'Class Sections',
    endpoint: 'GET /api/class-sections/:id/students',
    purpose: 'Class roster: students enrolled in a section (Active by default).',
    sql: `SELECT e.enrollment_id, s.student_id, s.registration_no, s.first_name, s.last_name,
       e.enrollment_date, e.status, e.parent_contact_status, e.parent_contact_date
FROM enrollment e
JOIN student s ON s.student_id = e.student_id
WHERE e.class_section_id = $1
  AND ($2::text IS NULL OR e.status = $2::text)
ORDER BY s.registration_no`,
  },
}
