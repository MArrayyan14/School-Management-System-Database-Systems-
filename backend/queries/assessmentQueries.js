const ASSESSMENT_SELECT = `SELECT a.assessment_id, a.class_section_id, cs.grade, cs.section_name, cs.academic_year,
       a.subject_id, sub.subject_code, sub.subject_name,
       a.teacher_id, t.first_name || ' ' || t.last_name AS teacher_name,
       a.assessment_name, a.assessment_type, a.assessment_date, a.total_marks,
       (SELECT COUNT(*) FROM academic_result ar
         WHERE ar.assessment_id = a.assessment_id) AS results_entered,
       (SELECT COUNT(*) FROM enrollment e
         WHERE e.class_section_id = a.class_section_id
           AND e.status = 'Active') AS students_in_section
FROM assessment a
JOIN class_section cs ON cs.class_section_id = a.class_section_id
JOIN subject sub      ON sub.subject_id = a.subject_id
JOIN teacher t        ON t.teacher_id = a.teacher_id`

export const assessmentQueries = {
  list: {
    id: 'ASM-01',
    page: 'Assessments',
    endpoint: 'GET /api/assessments',
    purpose: 'List assessments with section, subject, teacher and how many results are entered; filter by section, subject, teacher, year or type.',
    sql: `${ASSESSMENT_SELECT}
WHERE ($1::bigint IS NULL OR a.class_section_id = $1::bigint)
  AND ($2::bigint IS NULL OR a.subject_id = $2::bigint)
  AND ($3::bigint IS NULL OR a.teacher_id = $3::bigint)
  AND ($4::text   IS NULL OR cs.academic_year = $4::text)
  AND ($5::text   IS NULL OR a.assessment_type = $5::text)
ORDER BY a.assessment_date DESC, a.assessment_id DESC`,
  },
  getById: {
    id: 'ASM-02',
    page: 'Assessments',
    endpoint: 'GET /api/assessments/:id',
    purpose: 'Fetch one assessment.',
    sql: `${ASSESSMENT_SELECT}
WHERE a.assessment_id = $1`,
  },
  insert: {
    id: 'ASM-03',
    page: 'Assessments',
    endpoint: 'POST /api/assessments',
    purpose: 'Create an assessment for a section / subject / teacher.',
    sql: `INSERT INTO assessment (class_section_id, subject_id, teacher_id,
                        assessment_name, assessment_type, assessment_date, total_marks)
VALUES ($1, $2, $3, $4, $5, $6, $7)
RETURNING assessment_id`,
  },
  update: {
    id: 'ASM-04',
    page: 'Assessments',
    endpoint: 'PUT /api/assessments/:id',
    purpose: 'Edit an assessment.',
    sql: `UPDATE assessment
SET class_section_id = $2, subject_id = $3, teacher_id = $4,
    assessment_name = $5, assessment_type = $6,
    assessment_date = $7, total_marks = $8
WHERE assessment_id = $1
RETURNING assessment_id`,
  },
  remove: {
    id: 'ASM-05',
    page: 'Assessments',
    endpoint: 'DELETE /api/assessments/:id',
    purpose: 'Delete an assessment (blocked once results exist).',
    sql: `DELETE FROM assessment
WHERE assessment_id = $1
RETURNING assessment_id`,
  },
  markSheet: {
    id: 'ASM-06',
    page: 'Academic Results',
    endpoint: 'GET /api/assessments/:id/results',
    purpose: 'Mark-entry sheet: every student of the assessment\'s section with the marks already entered (NULL when not yet entered).',
    sql: `SELECT e.enrollment_id, s.student_id, s.registration_no, s.first_name, s.last_name,
       ar.result_id, ar.obtained_marks, ar.remarks, a.total_marks
FROM assessment a
JOIN enrollment e ON e.class_section_id = a.class_section_id
JOIN student s    ON s.student_id = e.student_id
LEFT JOIN academic_result ar
       ON ar.enrollment_id = e.enrollment_id
      AND ar.assessment_id = a.assessment_id
WHERE a.assessment_id = $1
  AND (e.status = 'Active' OR ar.result_id IS NOT NULL)
ORDER BY s.registration_no`,
  },
}

export const resultQueries = {
  list: {
    id: 'RES-01',
    page: 'Academic Results',
    endpoint: 'GET /api/results',
    purpose: 'Paginated list of results with student, subject, assessment and percentage; filter by assessment, student, section or subject.',
    sql: `SELECT ar.result_id, ar.enrollment_id, ar.assessment_id,
       s.student_id, s.registration_no, s.first_name, s.last_name,
       cs.grade, cs.section_name, cs.academic_year,
       sub.subject_name, a.assessment_name, a.assessment_type, a.assessment_date,
       a.total_marks, ar.obtained_marks,
       ROUND(100.0 * ar.obtained_marks / a.total_marks, 2) AS percentage,
       ar.remarks,
       COUNT(*) OVER() AS total_count
FROM academic_result ar
JOIN enrollment e     ON e.enrollment_id = ar.enrollment_id
JOIN student s        ON s.student_id = e.student_id
JOIN class_section cs ON cs.class_section_id = e.class_section_id
JOIN assessment a     ON a.assessment_id = ar.assessment_id
JOIN subject sub      ON sub.subject_id = a.subject_id
WHERE ($1::bigint IS NULL OR ar.assessment_id = $1::bigint)
  AND ($2::bigint IS NULL OR e.student_id = $2::bigint)
  AND ($3::bigint IS NULL OR e.class_section_id = $3::bigint)
  AND ($4::bigint IS NULL OR a.subject_id = $4::bigint)
ORDER BY a.assessment_date DESC, s.registration_no
LIMIT $5 OFFSET $6`,
  },
  save: {
    id: 'RES-02',
    page: 'Academic Results',
    endpoint: 'POST /api/results  |  POST /api/results/bulk',
    purpose: 'Create or update a result by calling the stored procedure save_academic_result (an upsert). The trigger trg_validate_academic_result checks section match and marks <= total.',
    uses: 'PROCEDURE save_academic_result + TRIGGER trg_validate_academic_result',
    sql: `CALL save_academic_result($1::bigint, $2::bigint, $3::numeric, $4::text)`,
  },
  getByKey: {
    id: 'RES-03',
    page: 'Academic Results',
    endpoint: 'POST /api/results',
    purpose: 'Read back the saved result row.',
    sql: `SELECT result_id, enrollment_id, assessment_id, obtained_marks, remarks
FROM academic_result
WHERE enrollment_id = $1 AND assessment_id = $2`,
  },
  remove: {
    id: 'RES-04',
    page: 'Academic Results',
    endpoint: 'DELETE /api/results/:id',
    purpose: 'Delete a result.',
    sql: `DELETE FROM academic_result
WHERE result_id = $1
RETURNING result_id`,
  },
}
