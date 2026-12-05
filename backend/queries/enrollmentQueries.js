const ENROLLMENT_SELECT = `SELECT e.enrollment_id, e.student_id, s.registration_no, s.first_name, s.last_name,
       e.class_section_id, cs.grade, cs.section_name, cs.academic_year,
       e.enrollment_date, e.status, e.parent_contact_status, e.parent_contact_date`

const ENROLLMENT_FROM = `FROM enrollment e
JOIN student s        ON s.student_id = e.student_id
JOIN class_section cs ON cs.class_section_id = e.class_section_id`

export const enrollmentQueries = {
  list: {
    id: 'ENR-01',
    page: 'Enrollments',
    endpoint: 'GET /api/enrollments',
    purpose: 'Paginated enrollment list with filters: student, class section, status, academic year, parent-contact status.',
    sql: `${ENROLLMENT_SELECT},
       COUNT(*) OVER() AS total_count
${ENROLLMENT_FROM}
WHERE ($1::bigint IS NULL OR e.student_id = $1::bigint)
  AND ($2::bigint IS NULL OR e.class_section_id = $2::bigint)
  AND ($3::text   IS NULL OR e.status = $3::text)
  AND ($4::text   IS NULL OR cs.academic_year = $4::text)
  AND ($5::text   IS NULL OR e.parent_contact_status = $5::text)
ORDER BY cs.academic_year DESC, cs.grade, cs.section_name, s.registration_no
LIMIT $6 OFFSET $7`,
  },
  getById: {
    id: 'ENR-02',
    page: 'Enrollments',
    endpoint: 'GET /api/enrollments/:id',
    purpose: 'Fetch one enrollment with student and section details.',
    sql: `${ENROLLMENT_SELECT}
${ENROLLMENT_FROM}
WHERE e.enrollment_id = $1`,
  },
  insert: {
    id: 'ENR-03',
    page: 'Enrollments',
    endpoint: 'POST /api/enrollments',
    purpose: 'Enrol a student in a class section. The trigger trg_validate_enrollment_capacity rejects the insert if the section is full.',
    sql: `INSERT INTO enrollment (student_id, class_section_id, enrollment_date, status)
VALUES ($1, $2, COALESCE($3::date, CURRENT_DATE), 'Active')
RETURNING enrollment_id`,
  },
  updateStatus: {
    id: 'ENR-04',
    page: 'Enrollments',
    endpoint: 'PATCH /api/enrollments/:id/status',
    purpose: 'Change an enrollment status (Active / Completed / Withdrawn).',
    sql: `UPDATE enrollment
SET status = $2
WHERE enrollment_id = $1
RETURNING enrollment_id`,
  },
  updateParentContact: {
    id: 'ENR-05',
    page: 'Enrollments',
    endpoint: 'PATCH /api/enrollments/:id/parent-contact',
    purpose: 'Record the parent-contact follow-up (Not Required / Pending / Contacted). The date is only kept when status is Contacted, as the CHECK constraint requires.',
    sql: `UPDATE enrollment
SET parent_contact_status = $2::varchar,
    parent_contact_date   = CASE WHEN $2::varchar = 'Contacted'
                                 THEN COALESCE($3::date, CURRENT_DATE)
                                 ELSE NULL END
WHERE enrollment_id = $1
RETURNING enrollment_id`,
  },
  promote: {
    id: 'ENR-06',
    page: 'Enrollments',
    endpoint: 'POST /api/enrollments/promote',
    purpose: 'Promote a student: calls the stored procedure promote_student, which completes the active enrollment and opens a new one (history is preserved).',
    uses: 'PROCEDURE promote_student',
    sql: `CALL promote_student($1::bigint, $2::bigint, COALESCE($3::date, CURRENT_DATE))`,
  },
  activeOfStudent: {
    id: 'ENR-07',
    page: 'Enrollments',
    endpoint: 'POST /api/enrollments/promote',
    purpose: 'Read back the new Active enrollment after a promotion.',
    sql: `${ENROLLMENT_SELECT}
${ENROLLMENT_FROM}
WHERE e.student_id = $1 AND e.status = 'Active'`,
  },
  remove: {
    id: 'ENR-08',
    page: 'Enrollments',
    endpoint: 'DELETE /api/enrollments/:id',
    purpose: 'Delete an enrollment (blocked if attendance or results exist; use status = Withdrawn instead).',
    sql: `DELETE FROM enrollment
WHERE enrollment_id = $1
RETURNING enrollment_id`,
  },
}
