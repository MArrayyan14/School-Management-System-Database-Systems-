export const teacherQueries = {
  list: {
    id: 'TCH-01',
    page: 'Teachers',
    endpoint: 'GET /api/teachers',
    purpose: 'List / search teachers (also feeds the "marked by" and assessment teacher dropdowns).',
    sql: `SELECT teacher_id, first_name, last_name, email, contact_number
FROM teacher
WHERE ($1::text IS NULL
       OR first_name ILIKE '%' || $1::text || '%'
       OR last_name  ILIKE '%' || $1::text || '%'
       OR email      ILIKE '%' || $1::text || '%')
ORDER BY first_name, last_name`,
  },
  getById: {
    id: 'TCH-02',
    page: 'Teachers',
    endpoint: 'GET /api/teachers/:id',
    purpose: 'Fetch one teacher.',
    sql: `SELECT teacher_id, first_name, last_name, email, contact_number
FROM teacher
WHERE teacher_id = $1`,
  },
  insert: {
    id: 'TCH-03',
    page: 'Teachers',
    endpoint: 'POST /api/teachers',
    purpose: 'Add a teacher.',
    sql: `INSERT INTO teacher (first_name, last_name, email, contact_number)
VALUES ($1, $2, $3, $4)
RETURNING *`,
  },
  update: {
    id: 'TCH-04',
    page: 'Teachers',
    endpoint: 'PUT /api/teachers/:id',
    purpose: 'Edit a teacher.',
    sql: `UPDATE teacher
SET first_name = $2, last_name = $3, email = $4, contact_number = $5
WHERE teacher_id = $1
RETURNING *`,
  },
  remove: {
    id: 'TCH-05',
    page: 'Teachers',
    endpoint: 'DELETE /api/teachers/:id',
    purpose: 'Delete a teacher (blocked if they own assessments or attendance records).',
    sql: `DELETE FROM teacher
WHERE teacher_id = $1
RETURNING teacher_id`,
  },
}

export const subjectQueries = {
  list: {
    id: 'SUB-01',
    page: 'Subjects',
    endpoint: 'GET /api/subjects',
    purpose: 'List / search subjects.',
    sql: `SELECT subject_id, subject_code, subject_name
FROM subject
WHERE ($1::text IS NULL
       OR subject_code ILIKE '%' || $1::text || '%'
       OR subject_name ILIKE '%' || $1::text || '%')
ORDER BY subject_code`,
  },
  getById: {
    id: 'SUB-02',
    page: 'Subjects',
    endpoint: 'GET /api/subjects/:id',
    purpose: 'Fetch one subject.',
    sql: `SELECT subject_id, subject_code, subject_name
FROM subject
WHERE subject_id = $1`,
  },
  insert: {
    id: 'SUB-03',
    page: 'Subjects',
    endpoint: 'POST /api/subjects',
    purpose: 'Add a subject.',
    sql: `INSERT INTO subject (subject_code, subject_name)
VALUES ($1, $2)
RETURNING *`,
  },
  update: {
    id: 'SUB-04',
    page: 'Subjects',
    endpoint: 'PUT /api/subjects/:id',
    purpose: 'Edit a subject.',
    sql: `UPDATE subject
SET subject_code = $2, subject_name = $3
WHERE subject_id = $1
RETURNING *`,
  },
  remove: {
    id: 'SUB-05',
    page: 'Subjects',
    endpoint: 'DELETE /api/subjects/:id',
    purpose: 'Delete a subject (blocked if assessments use it).',
    sql: `DELETE FROM subject
WHERE subject_id = $1
RETURNING subject_id`,
  },
}
