export const dashboardQueries = {
  counts: {
    id: 'DSH-01',
    page: 'Dashboard',
    endpoint: 'GET /api/dashboard',
    purpose: 'Headline counters for the stat cards (students, active enrollments, sections, teachers, subjects, assessments, pending parent contacts).',
    sql: `SELECT
  (SELECT COUNT(*) FROM student) AS total_students,
  (SELECT COUNT(*) FROM enrollment e
     JOIN class_section cs ON cs.class_section_id = e.class_section_id
    WHERE e.status = 'Active' AND cs.academic_year = $1::text) AS active_enrollments,
  (SELECT COUNT(*) FROM class_section WHERE academic_year = $1::text) AS class_sections,
  (SELECT COUNT(*) FROM teacher) AS teachers,
  (SELECT COUNT(*) FROM subject) AS subjects,
  (SELECT COUNT(*) FROM assessment a
     JOIN class_section cs ON cs.class_section_id = a.class_section_id
    WHERE cs.academic_year = $1::text) AS assessments,
  (SELECT COUNT(*) FROM enrollment
    WHERE status = 'Active' AND parent_contact_status = 'Pending') AS pending_parent_contacts`,
  },
  attendanceRate: {
    id: 'DSH-02',
    page: 'Dashboard',
    endpoint: 'GET /api/dashboard',
    purpose: 'School-wide attendance rate = attended days / instructional days over all Active enrollments (from vw_student_attendance).',
    sql: `SELECT ROUND(100.0 * SUM(v.attended_days)
                  / NULLIF(SUM(v.total_instructional_days), 0), 2) AS attendance_rate
FROM vw_student_attendance v
JOIN enrollment e ON e.enrollment_id = v.enrollment_id
WHERE e.status = 'Active'
  AND v.academic_year = $1::text`,
  },
  lowAttendance: {
    id: 'DSH-03',
    page: 'Dashboard',
    endpoint: 'GET /api/dashboard',
    purpose: 'Attendance-alert card: the five students furthest below their section threshold (vw_low_attendance) and the total count.',
    sql: `SELECT enrollment_id, student_id, registration_no, first_name, last_name,
       grade, section_name, attendance_percentage, attendance_threshold,
       COUNT(*) OVER() AS total_count
FROM vw_low_attendance
WHERE academic_year = $1::text
ORDER BY (attendance_threshold - attendance_percentage) DESC
LIMIT 5`,
  },
  missingAttendance: {
    id: 'DSH-04',
    page: 'Dashboard',
    endpoint: 'GET /api/dashboard',
    purpose: 'How many attendance entries are still missing for Active students (vw_missing_attendance) and how many students are affected.',
    sql: `SELECT COUNT(*) AS missing_entries,
       COUNT(DISTINCT enrollment_id) AS students_affected
FROM vw_missing_attendance`,
  },
  recentStudents: {
    id: 'DSH-05',
    page: 'Dashboard',
    endpoint: 'GET /api/dashboard',
    purpose: 'The five most recently registered students with their current class.',
    sql: `SELECT s.student_id, s.registration_no, s.first_name, s.last_name,
       cur.grade, cur.section_name, cur.status AS enrollment_status
FROM student s
LEFT JOIN LATERAL (
    SELECT e.status, cs.grade, cs.section_name
    FROM enrollment e
    JOIN class_section cs ON cs.class_section_id = e.class_section_id
    WHERE e.student_id = s.student_id
    ORDER BY (e.status = 'Active') DESC, e.enrollment_date DESC, e.enrollment_id DESC
    LIMIT 1
) cur ON TRUE
ORDER BY s.student_id DESC
LIMIT 5`,
  },
}

export const reportQueries = {
  attendanceSummary: {
    id: 'REP-01',
    page: 'Reports',
    endpoint: 'GET /api/reports/attendance-summary',
    purpose: 'Attendance percentage of every student, from the vw_student_attendance view; filter by year, grade, section, registration no. or enrollment status.',
    sql: `SELECT v.*, e.status AS enrollment_status
FROM vw_student_attendance v
JOIN enrollment e ON e.enrollment_id = v.enrollment_id
WHERE ($1::text IS NULL OR v.academic_year = $1::text)
  AND ($2::text IS NULL OR v.grade = $2::text)
  AND ($3::text IS NULL OR v.section_name = $3::text)
  AND ($4::text IS NULL OR v.registration_no = $4::text)
  AND ($5::text IS NULL OR e.status = $5::text)
ORDER BY v.academic_year DESC, v.grade, v.section_name, v.registration_no`,
  },
  sectionAttendance: {
    id: 'REP-02',
    page: 'Reports',
    endpoint: 'GET /api/reports/section-attendance',
    purpose: 'Attendance rate per class section (aggregates vw_student_attendance) and how many students are below the threshold.',
    sql: `SELECT v.academic_year, v.grade, v.section_name,
       COUNT(*) AS students,
       ROUND(100.0 * SUM(v.attended_days)
             / NULLIF(SUM(v.total_instructional_days), 0), 2) AS attendance_percentage,
       MAX(v.attendance_threshold) AS attendance_threshold,
       COUNT(*) FILTER (WHERE v.attendance_percentage < v.attendance_threshold) AS below_threshold
FROM vw_student_attendance v
JOIN enrollment e ON e.enrollment_id = v.enrollment_id
WHERE e.status = 'Active'
  AND ($1::text IS NULL OR v.academic_year = $1::text)
GROUP BY v.academic_year, v.grade, v.section_name
ORDER BY v.academic_year DESC, v.grade, v.section_name`,
  },
  lowAttendance: {
    id: 'REP-03',
    page: 'Reports',
    endpoint: 'GET /api/reports/low-attendance',
    purpose: 'Students below their section\'s attendance threshold (vw_low_attendance) with the shortfall and parent-contact follow-up status.',
    sql: `SELECT v.enrollment_id, v.student_id, v.registration_no, v.first_name, v.last_name,
       v.grade, v.section_name, v.academic_year,
       v.recorded_days, v.attended_days, v.absent_days, v.total_instructional_days,
       v.attendance_percentage, v.attendance_threshold,
       ROUND(v.attendance_threshold - v.attendance_percentage, 2) AS shortfall,
       e.parent_contact_status, e.parent_contact_date
FROM vw_low_attendance v
JOIN enrollment e ON e.enrollment_id = v.enrollment_id
WHERE ($1::text IS NULL OR v.academic_year = $1::text)
  AND ($2::text IS NULL OR v.grade = $2::text)
  AND ($3::text IS NULL OR v.section_name = $3::text)
ORDER BY shortfall DESC, v.registration_no`,
  },
  missingAttendance: {
    id: 'REP-04',
    page: 'Reports',
    endpoint: 'GET /api/reports/missing-attendance',
    purpose: 'Instructional days with no attendance entry for an Active student (vw_missing_attendance), paginated.',
    sql: `SELECT enrollment_id, registration_no, first_name, last_name,
       grade, section_name, school_date,
       COUNT(*) OVER() AS total_count
FROM vw_missing_attendance
WHERE ($1::text IS NULL OR grade = $1::text)
  AND ($2::text IS NULL OR section_name = $2::text)
  AND ($3::date IS NULL OR school_date >= $3::date)
  AND ($4::date IS NULL OR school_date <= $4::date)
ORDER BY school_date DESC, grade, section_name, registration_no
LIMIT $5 OFFSET $6`,
  },
  academicHistory: {
    id: 'REP-05',
    page: 'Reports',
    endpoint: 'GET /api/reports/academic-history',
    purpose: 'Academic history across all years (vw_student_academic_history) with percentage; filter by registration no. and/or year.',
    sql: `SELECT h.*,
       ROUND(100.0 * h.obtained_marks / h.total_marks, 2) AS percentage
FROM vw_student_academic_history h
WHERE ($1::text IS NULL OR h.registration_no = $1::text)
  AND ($2::text IS NULL OR h.academic_year = $2::text)
ORDER BY h.registration_no, h.academic_year DESC, h.assessment_date DESC, h.subject_name`,
  },
  assessmentPerformance: {
    id: 'REP-06',
    page: 'Reports',
    endpoint: 'GET /api/reports/assessment-performance',
    purpose: 'Class performance per assessment: results entered, average / lowest / highest marks and average percentage.',
    sql: `SELECT a.assessment_id, a.assessment_name, a.assessment_type, a.assessment_date,
       sub.subject_name, cs.grade, cs.section_name, cs.academic_year, a.total_marks,
       COUNT(ar.result_id) AS results_entered,
       ROUND(AVG(ar.obtained_marks), 2) AS average_marks,
       MIN(ar.obtained_marks) AS lowest_marks,
       MAX(ar.obtained_marks) AS highest_marks,
       ROUND(100.0 * AVG(ar.obtained_marks) / a.total_marks, 2) AS average_percentage
FROM assessment a
JOIN subject sub      ON sub.subject_id = a.subject_id
JOIN class_section cs ON cs.class_section_id = a.class_section_id
LEFT JOIN academic_result ar ON ar.assessment_id = a.assessment_id
WHERE ($1::text   IS NULL OR cs.academic_year = $1::text)
  AND ($2::bigint IS NULL OR a.class_section_id = $2::bigint)
GROUP BY a.assessment_id, sub.subject_id, cs.class_section_id
ORDER BY a.assessment_date DESC, a.assessment_id DESC`,
  },
}
