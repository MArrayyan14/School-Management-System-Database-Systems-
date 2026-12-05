const NOT_EXISTS_ATTENDANCE = `NOT EXISTS (
    SELECT 1
    FROM attendance a
    JOIN enrollment e     ON e.enrollment_id = a.enrollment_id
    JOIN class_section cs ON cs.class_section_id = e.class_section_id
    WHERE cs.academic_year = sd.academic_year
      AND a.attendance_date = sd.school_date
)`

export const schoolDayQueries = {
  currentYear: {
    id: 'CAL-01',
    page: 'Dashboard / Settings',
    endpoint: 'GET /api/dashboard  |  GET /api/academic-years',
    purpose: 'Work out the "current" academic year: the year of the school day nearest to today (falls back to the newest class-section year).',
    sql: `SELECT COALESCE(
         (SELECT academic_year
            FROM school_day
           ORDER BY ABS(school_date - CURRENT_DATE), school_date DESC
           LIMIT 1),
         (SELECT MAX(academic_year) FROM class_section)
       ) AS academic_year`,
  },
  years: {
    id: 'CAL-02',
    page: 'Settings',
    endpoint: 'GET /api/academic-years',
    purpose: 'All academic years that exist (used for filter dropdowns).',
    sql: `SELECT academic_year FROM class_section
UNION
SELECT academic_year FROM school_day
ORDER BY academic_year DESC`,
  },
  list: {
    id: 'CAL-03',
    page: 'Settings',
    endpoint: 'GET /api/school-days',
    purpose: 'School calendar for a year / date range.',
    sql: `SELECT school_day_id, academic_year, school_date, is_instructional, description
FROM school_day
WHERE ($1::text    IS NULL OR academic_year = $1::text)
  AND ($2::date    IS NULL OR school_date >= $2::date)
  AND ($3::date    IS NULL OR school_date <= $3::date)
  AND ($4::boolean IS NULL OR is_instructional = $4::boolean)
ORDER BY school_date`,
  },
  getById: {
    id: 'CAL-04',
    page: 'Settings',
    endpoint: 'PUT|DELETE /api/school-days/:id',
    purpose: 'Fetch one calendar day.',
    sql: `SELECT school_day_id, academic_year, school_date, is_instructional, description
FROM school_day
WHERE school_day_id = $1`,
  },
  insert: {
    id: 'CAL-05',
    page: 'Settings',
    endpoint: 'POST /api/school-days',
    purpose: 'Add one calendar day.',
    sql: `INSERT INTO school_day (academic_year, school_date, is_instructional, description)
VALUES ($1, $2::date, COALESCE($3::boolean, TRUE), $4)
RETURNING *`,
  },
  generate: {
    id: 'CAL-06',
    page: 'Settings',
    endpoint: 'POST /api/school-days/generate',
    purpose: 'Generate a date range: Monday-Friday are instructional, weekends and listed holidays are not. Existing dates are skipped.',
    sql: `INSERT INTO school_day (academic_year, school_date, is_instructional, description)
SELECT $1::varchar,
       g.d::date,
       (EXTRACT(ISODOW FROM g.d) BETWEEN 1 AND 5
        AND NOT (g.d::date = ANY($4::date[]))),
       CASE WHEN g.d::date = ANY($4::date[]) THEN 'Holiday'
            WHEN EXTRACT(ISODOW FROM g.d) IN (6, 7) THEN 'Weekend' END
FROM generate_series($2::date, $3::date, INTERVAL '1 day') AS g(d)
ON CONFLICT (academic_year, school_date) DO NOTHING
RETURNING school_day_id`,
  },
  update: {
    id: 'CAL-07',
    page: 'Settings',
    endpoint: 'PUT /api/school-days/:id',
    purpose: 'Mark a day instructional / non-instructional or change its description. A day that already has attendance cannot be switched to non-instructional.',
    sql: `UPDATE school_day sd
SET is_instructional = $2::boolean,
    description = $3
WHERE sd.school_day_id = $1
  AND ($2::boolean = TRUE OR ${NOT_EXISTS_ATTENDANCE})
RETURNING sd.school_day_id, sd.academic_year, sd.school_date, sd.is_instructional, sd.description`,
  },
  remove: {
    id: 'CAL-08',
    page: 'Settings',
    endpoint: 'DELETE /api/school-days/:id',
    purpose: 'Remove a calendar day, unless attendance has already been recorded on it.',
    sql: `DELETE FROM school_day sd
WHERE sd.school_day_id = $1
  AND ${NOT_EXISTS_ATTENDANCE}
RETURNING sd.school_day_id`,
  },
}
