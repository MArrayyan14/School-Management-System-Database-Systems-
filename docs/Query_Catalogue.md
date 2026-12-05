# SQL Query Catalogue

Generated from `backend/queries/*.js` — 70 queries. Every query is parameterised (`$1`, `$2` ...) so user input never reaches the SQL text.

| ID | Page | Endpoint | Uses |
|---|---|---|---|
| DSH-01 | Dashboard | `GET /api/dashboard` |  |
| DSH-02 | Dashboard | `GET /api/dashboard` |  |
| DSH-03 | Dashboard | `GET /api/dashboard` |  |
| DSH-04 | Dashboard | `GET /api/dashboard` |  |
| DSH-05 | Dashboard | `GET /api/dashboard` |  |
| CAL-01 | Dashboard / Settings | `GET /api/dashboard  |  GET /api/academic-years` |  |
| STU-01 | Students | `GET /api/students` |  |
| STU-02 | Students | `GET /api/students/:id` |  |
| STU-03 | Students | `POST /api/students` |  |
| STU-04 | Students | `PUT /api/students/:id` |  |
| STU-05 | Students | `DELETE /api/students/:id` |  |
| STU-06 | Students | `GET /api/students/:id/enrollments` |  |
| STU-07 | Students | `GET /api/students/:id/attendance` |  |
| STU-08 | Students | `GET /api/students/:id/results` |  |
| ENR-01 | Enrollments | `GET /api/enrollments` |  |
| ENR-02 | Enrollments | `GET /api/enrollments/:id` |  |
| ENR-03 | Enrollments | `POST /api/enrollments` |  |
| ENR-04 | Enrollments | `PATCH /api/enrollments/:id/status` |  |
| ENR-05 | Enrollments | `PATCH /api/enrollments/:id/parent-contact` |  |
| ENR-06 | Enrollments | `POST /api/enrollments/promote` | PROCEDURE promote_student |
| ENR-07 | Enrollments | `POST /api/enrollments/promote` |  |
| ENR-08 | Enrollments | `DELETE /api/enrollments/:id` |  |
| ATT-01 | Attendance | `GET /api/attendance/roster` |  |
| ATT-02 | Attendance | `GET /api/attendance/roster` |  |
| ATT-03 | Attendance | `GET /api/attendance` |  |
| ATT-04 | Attendance | `POST /api/attendance  |  POST /api/attendance/bulk` | PROCEDURE record_attendance + TRIGGER trg_validate_attendance_day |
| ATT-05 | Attendance | `POST /api/attendance` |  |
| ATT-06 | Attendance | `PUT /api/attendance/:id` | TRIGGER trg_validate_attendance_day |
| ATT-07 | Attendance | `POST /api/attendance/bulk` | TRIGGER trg_validate_attendance_day |
| ATT-08 | Attendance | `POST /api/attendance/bulk` |  |
| ATT-09 | Attendance | `DELETE /api/attendance/:id` |  |
| SUB-01 | Subjects | `GET /api/subjects` |  |
| SUB-02 | Subjects | `GET /api/subjects/:id` |  |
| SUB-03 | Subjects | `POST /api/subjects` |  |
| SUB-04 | Subjects | `PUT /api/subjects/:id` |  |
| SUB-05 | Subjects | `DELETE /api/subjects/:id` |  |
| ASM-01 | Assessments | `GET /api/assessments` |  |
| ASM-02 | Assessments | `GET /api/assessments/:id` |  |
| ASM-03 | Assessments | `POST /api/assessments` |  |
| ASM-04 | Assessments | `PUT /api/assessments/:id` |  |
| ASM-05 | Assessments | `DELETE /api/assessments/:id` |  |
| ASM-06 | Academic Results | `GET /api/assessments/:id/results` |  |
| RES-01 | Academic Results | `GET /api/results` |  |
| RES-02 | Academic Results | `POST /api/results  |  POST /api/results/bulk` | PROCEDURE save_academic_result + TRIGGER trg_validate_academic_result |
| RES-03 | Academic Results | `POST /api/results` |  |
| RES-04 | Academic Results | `DELETE /api/results/:id` |  |
| REP-01 | Reports | `GET /api/reports/attendance-summary` |  |
| REP-02 | Reports | `GET /api/reports/section-attendance` |  |
| REP-03 | Reports | `GET /api/reports/low-attendance` |  |
| REP-04 | Reports | `GET /api/reports/missing-attendance` |  |
| REP-05 | Reports | `GET /api/reports/academic-history` |  |
| REP-06 | Reports | `GET /api/reports/assessment-performance` |  |
| SEC-01 | Class Sections | `GET /api/class-sections` |  |
| SEC-02 | Class Sections | `GET /api/class-sections/:id` |  |
| SEC-03 | Class Sections | `POST /api/class-sections` |  |
| SEC-04 | Class Sections | `PUT /api/class-sections/:id` |  |
| SEC-05 | Class Sections | `DELETE /api/class-sections/:id` |  |
| SEC-06 | Class Sections | `GET /api/class-sections/:id/students` |  |
| TCH-01 | Teachers | `GET /api/teachers` |  |
| TCH-02 | Teachers | `GET /api/teachers/:id` |  |
| TCH-03 | Teachers | `POST /api/teachers` |  |
| TCH-04 | Teachers | `PUT /api/teachers/:id` |  |
| TCH-05 | Teachers | `DELETE /api/teachers/:id` |  |
| CAL-02 | Settings | `GET /api/academic-years` |  |
| CAL-03 | Settings | `GET /api/school-days` |  |
| CAL-04 | Settings | `PUT|DELETE /api/school-days/:id` |  |
| CAL-05 | Settings | `POST /api/school-days` |  |
| CAL-06 | Settings | `POST /api/school-days/generate` |  |
| CAL-07 | Settings | `PUT /api/school-days/:id` |  |
| CAL-08 | Settings | `DELETE /api/school-days/:id` |  |

---

## Dashboard

### DSH-01

**Purpose:** Headline counters for the stat cards (students, active enrollments, sections, teachers, subjects, assessments, pending parent contacts).

**Endpoint:** `GET /api/dashboard`

```sql
SELECT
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
    WHERE status = 'Active' AND parent_contact_status = 'Pending') AS pending_parent_contacts
```

### DSH-02

**Purpose:** School-wide attendance rate = attended days / instructional days over all Active enrollments (from vw_student_attendance).

**Endpoint:** `GET /api/dashboard`

```sql
SELECT ROUND(100.0 * SUM(v.attended_days)
                  / NULLIF(SUM(v.total_instructional_days), 0), 2) AS attendance_rate
FROM vw_student_attendance v
JOIN enrollment e ON e.enrollment_id = v.enrollment_id
WHERE e.status = 'Active'
  AND v.academic_year = $1::text
```

### DSH-03

**Purpose:** Attendance-alert card: the five students furthest below their section threshold (vw_low_attendance) and the total count.

**Endpoint:** `GET /api/dashboard`

```sql
SELECT enrollment_id, student_id, registration_no, first_name, last_name,
       grade, section_name, attendance_percentage, attendance_threshold,
       COUNT(*) OVER() AS total_count
FROM vw_low_attendance
WHERE academic_year = $1::text
ORDER BY (attendance_threshold - attendance_percentage) DESC
LIMIT 5
```

### DSH-04

**Purpose:** How many attendance entries are still missing for Active students (vw_missing_attendance) and how many students are affected.

**Endpoint:** `GET /api/dashboard`

```sql
SELECT COUNT(*) AS missing_entries,
       COUNT(DISTINCT enrollment_id) AS students_affected
FROM vw_missing_attendance
```

### DSH-05

**Purpose:** The five most recently registered students with their current class.

**Endpoint:** `GET /api/dashboard`

```sql
SELECT s.student_id, s.registration_no, s.first_name, s.last_name,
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
LIMIT 5
```

---

## Dashboard / Settings

### CAL-01

**Purpose:** Work out the "current" academic year: the year of the school day nearest to today (falls back to the newest class-section year).

**Endpoint:** `GET /api/dashboard  |  GET /api/academic-years`

```sql
SELECT COALESCE(
         (SELECT academic_year
            FROM school_day
           ORDER BY ABS(school_date - CURRENT_DATE), school_date DESC
           LIMIT 1),
         (SELECT MAX(academic_year) FROM class_section)
       ) AS academic_year
```

---

## Students

### STU-01

**Purpose:** Paginated student directory with search (name / registration no.), optional filter by current class section and enrollment status, and sorting.

**Endpoint:** `GET /api/students`

```sql
SELECT 
    s.student_id, s.registration_no, s.first_name, s.last_name,
    s.date_of_birth, s.gender, s.admission_date,
    s.guardian_name, s.guardian_contact,
    cur.enrollment_id    AS current_enrollment_id,
    cur.class_section_id AS current_class_section_id,
    cur.grade, cur.section_name, cur.academic_year,
    cur.status           AS enrollment_status,
       COUNT(*) OVER() AS total_count
FROM student s
LEFT JOIN LATERAL (
    SELECT e.enrollment_id, e.class_section_id, e.status,
           cs.grade, cs.section_name, cs.academic_year
    FROM enrollment e
    JOIN class_section cs ON cs.class_section_id = e.class_section_id
    WHERE e.student_id = s.student_id
    ORDER BY (e.status = 'Active') DESC, e.enrollment_date DESC, e.enrollment_id DESC
    LIMIT 1
) cur ON TRUE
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
LIMIT $5 OFFSET $6
```

### STU-02

**Purpose:** Fetch one student together with their current enrollment (profile page).

**Endpoint:** `GET /api/students/:id`

```sql
SELECT 
    s.student_id, s.registration_no, s.first_name, s.last_name,
    s.date_of_birth, s.gender, s.admission_date,
    s.guardian_name, s.guardian_contact,
    cur.enrollment_id    AS current_enrollment_id,
    cur.class_section_id AS current_class_section_id,
    cur.grade, cur.section_name, cur.academic_year,
    cur.status           AS enrollment_status
FROM student s
LEFT JOIN LATERAL (
    SELECT e.enrollment_id, e.class_section_id, e.status,
           cs.grade, cs.section_name, cs.academic_year
    FROM enrollment e
    JOIN class_section cs ON cs.class_section_id = e.class_section_id
    WHERE e.student_id = s.student_id
    ORDER BY (e.status = 'Active') DESC, e.enrollment_date DESC, e.enrollment_id DESC
    LIMIT 1
) cur ON TRUE
WHERE s.student_id = $1
```

### STU-03

**Purpose:** Register a new student. admission_date defaults to today.

**Endpoint:** `POST /api/students`

```sql
INSERT INTO student (registration_no, first_name, last_name, date_of_birth,
                     gender, admission_date, guardian_name, guardian_contact)
VALUES ($1, $2, $3, $4, $5, COALESCE($6::date, CURRENT_DATE), $7, $8)
RETURNING *
```

### STU-04

**Purpose:** Edit a student record.

**Endpoint:** `PUT /api/students/:id`

```sql
UPDATE student
SET registration_no  = $2,
    first_name       = $3,
    last_name        = $4,
    date_of_birth    = $5,
    gender           = $6,
    admission_date   = COALESCE($7::date, admission_date),
    guardian_name    = $8,
    guardian_contact = $9
WHERE student_id = $1
RETURNING *
```

### STU-05

**Purpose:** Delete a student. Rejected by the ON DELETE RESTRICT foreign keys if the student has enrollments.

**Endpoint:** `DELETE /api/students/:id`

```sql
DELETE FROM student
WHERE student_id = $1
RETURNING student_id
```

### STU-06

**Purpose:** Full enrollment history of a student (one row per class section / year).

**Endpoint:** `GET /api/students/:id/enrollments`

```sql
SELECT e.enrollment_id, e.class_section_id, cs.grade, cs.section_name,
       cs.academic_year, e.enrollment_date, e.status,
       e.parent_contact_status, e.parent_contact_date
FROM enrollment e
JOIN class_section cs ON cs.class_section_id = e.class_section_id
WHERE e.student_id = $1
ORDER BY e.enrollment_date DESC, e.enrollment_id DESC
```

### STU-07

**Purpose:** Attendance percentage of a student per enrollment, read from the vw_student_attendance view.

**Endpoint:** `GET /api/students/:id/attendance`

```sql
SELECT *
FROM vw_student_attendance
WHERE student_id = $1
ORDER BY academic_year DESC
```

### STU-08

**Purpose:** All assessment results of a student, read from the vw_student_academic_history view, with the percentage scored.

**Endpoint:** `GET /api/students/:id/results`

```sql
SELECT h.*,
       ROUND(100.0 * h.obtained_marks / h.total_marks, 2) AS percentage
FROM vw_student_academic_history h
WHERE h.registration_no = (SELECT registration_no FROM student WHERE student_id = $1)
ORDER BY h.academic_year DESC, h.assessment_date DESC, h.subject_name
```

---

## Enrollments

### ENR-01

**Purpose:** Paginated enrollment list with filters: student, class section, status, academic year, parent-contact status.

**Endpoint:** `GET /api/enrollments`

```sql
SELECT e.enrollment_id, e.student_id, s.registration_no, s.first_name, s.last_name,
       e.class_section_id, cs.grade, cs.section_name, cs.academic_year,
       e.enrollment_date, e.status, e.parent_contact_status, e.parent_contact_date,
       COUNT(*) OVER() AS total_count
FROM enrollment e
JOIN student s        ON s.student_id = e.student_id
JOIN class_section cs ON cs.class_section_id = e.class_section_id
WHERE ($1::bigint IS NULL OR e.student_id = $1::bigint)
  AND ($2::bigint IS NULL OR e.class_section_id = $2::bigint)
  AND ($3::text   IS NULL OR e.status = $3::text)
  AND ($4::text   IS NULL OR cs.academic_year = $4::text)
  AND ($5::text   IS NULL OR e.parent_contact_status = $5::text)
ORDER BY cs.academic_year DESC, cs.grade, cs.section_name, s.registration_no
LIMIT $6 OFFSET $7
```

### ENR-02

**Purpose:** Fetch one enrollment with student and section details.

**Endpoint:** `GET /api/enrollments/:id`

```sql
SELECT e.enrollment_id, e.student_id, s.registration_no, s.first_name, s.last_name,
       e.class_section_id, cs.grade, cs.section_name, cs.academic_year,
       e.enrollment_date, e.status, e.parent_contact_status, e.parent_contact_date
FROM enrollment e
JOIN student s        ON s.student_id = e.student_id
JOIN class_section cs ON cs.class_section_id = e.class_section_id
WHERE e.enrollment_id = $1
```

### ENR-03

**Purpose:** Enrol a student in a class section. The trigger trg_validate_enrollment_capacity rejects the insert if the section is full.

**Endpoint:** `POST /api/enrollments`

```sql
INSERT INTO enrollment (student_id, class_section_id, enrollment_date, status)
VALUES ($1, $2, COALESCE($3::date, CURRENT_DATE), 'Active')
RETURNING enrollment_id
```

### ENR-04

**Purpose:** Change an enrollment status (Active / Completed / Withdrawn).

**Endpoint:** `PATCH /api/enrollments/:id/status`

```sql
UPDATE enrollment
SET status = $2
WHERE enrollment_id = $1
RETURNING enrollment_id
```

### ENR-05

**Purpose:** Record the parent-contact follow-up (Not Required / Pending / Contacted). The date is only kept when status is Contacted, as the CHECK constraint requires.

**Endpoint:** `PATCH /api/enrollments/:id/parent-contact`

```sql
UPDATE enrollment
SET parent_contact_status = $2::varchar,
    parent_contact_date   = CASE WHEN $2::varchar = 'Contacted'
                                 THEN COALESCE($3::date, CURRENT_DATE)
                                 ELSE NULL END
WHERE enrollment_id = $1
RETURNING enrollment_id
```

### ENR-06

**Purpose:** Promote a student: calls the stored procedure promote_student, which completes the active enrollment and opens a new one (history is preserved).

**Endpoint:** `POST /api/enrollments/promote`

**Database objects:** PROCEDURE promote_student

```sql
CALL promote_student($1::bigint, $2::bigint, COALESCE($3::date, CURRENT_DATE))
```

### ENR-07

**Purpose:** Read back the new Active enrollment after a promotion.

**Endpoint:** `POST /api/enrollments/promote`

```sql
SELECT e.enrollment_id, e.student_id, s.registration_no, s.first_name, s.last_name,
       e.class_section_id, cs.grade, cs.section_name, cs.academic_year,
       e.enrollment_date, e.status, e.parent_contact_status, e.parent_contact_date
FROM enrollment e
JOIN student s        ON s.student_id = e.student_id
JOIN class_section cs ON cs.class_section_id = e.class_section_id
WHERE e.student_id = $1 AND e.status = 'Active'
```

### ENR-08

**Purpose:** Delete an enrollment (blocked if attendance or results exist; use status = Withdrawn instead).

**Endpoint:** `DELETE /api/enrollments/:id`

```sql
DELETE FROM enrollment
WHERE enrollment_id = $1
RETURNING enrollment_id
```

---

## Attendance

### ATT-01

**Purpose:** Daily attendance sheet: all Active students of a section for one date, with the status already recorded (NULL = not yet marked).

**Endpoint:** `GET /api/attendance/roster`

```sql
SELECT e.enrollment_id, s.student_id, s.registration_no, s.first_name, s.last_name,
       a.attendance_id, a.status, a.remarks, a.marked_by_teacher_id, a.marked_at
FROM enrollment e
JOIN student s ON s.student_id = e.student_id
LEFT JOIN attendance a
       ON a.enrollment_id = e.enrollment_id
      AND a.attendance_date = $2::date
WHERE e.class_section_id = $1
  AND e.status = 'Active'
ORDER BY s.registration_no
```

### ATT-02

**Purpose:** Tell the UI whether the chosen date is an instructional day for the section's academic year (attendance can only be marked on those days).

**Endpoint:** `GET /api/attendance/roster`

```sql
SELECT sd.school_date, sd.is_instructional, sd.description
FROM class_section cs
JOIN school_day sd ON sd.academic_year = cs.academic_year
WHERE cs.class_section_id = $1
  AND sd.school_date = $2::date
```

### ATT-03

**Purpose:** Paginated attendance history with filters: enrollment, section, date range, status.

**Endpoint:** `GET /api/attendance`

```sql
SELECT a.attendance_id, a.enrollment_id,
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
LIMIT $6 OFFSET $7
```

### ATT-04

**Purpose:** Record one attendance entry by calling the stored procedure record_attendance. The trigger trg_validate_attendance_day rejects non-instructional days.

**Endpoint:** `POST /api/attendance  |  POST /api/attendance/bulk`

**Database objects:** PROCEDURE record_attendance + TRIGGER trg_validate_attendance_day

```sql
CALL record_attendance($1::bigint, $2::date, $3::varchar, $4::bigint, $5::text)
```

### ATT-05

**Purpose:** Read back the attendance row just recorded.

**Endpoint:** `POST /api/attendance`

```sql
SELECT attendance_id, enrollment_id, attendance_date, status,
       marked_by_teacher_id, marked_at, remarks
FROM attendance
WHERE enrollment_id = $1 AND attendance_date = $2::date
```

### ATT-06

**Purpose:** Correct an attendance entry (status / remarks). The same date-validation trigger fires on UPDATE.

**Endpoint:** `PUT /api/attendance/:id`

**Database objects:** TRIGGER trg_validate_attendance_day

```sql
UPDATE attendance
SET status = $2, remarks = $3, marked_by_teacher_id = $4,
    marked_at = CURRENT_TIMESTAMP
WHERE attendance_id = $1
RETURNING attendance_id, enrollment_id, attendance_date, status,
          marked_by_teacher_id, marked_at, remarks
```

### ATT-07

**Purpose:** Bulk save, step 1: if attendance already exists for the student and date, update it (so a teacher can re-submit the sheet).

**Endpoint:** `POST /api/attendance/bulk`

**Database objects:** TRIGGER trg_validate_attendance_day

```sql
UPDATE attendance
SET status = $3, remarks = $4, marked_by_teacher_id = $5,
    marked_at = CURRENT_TIMESTAMP
WHERE enrollment_id = $1 AND attendance_date = $2::date
RETURNING attendance_id
```

### ATT-08

**Purpose:** Bulk save guard: confirm every submitted enrollment is Active in the chosen section.

**Endpoint:** `POST /api/attendance/bulk`

```sql
SELECT enrollment_id
FROM enrollment
WHERE class_section_id = $1
  AND status = 'Active'
  AND enrollment_id = ANY($2::bigint[])
```

### ATT-09

**Purpose:** Delete an attendance entry.

**Endpoint:** `DELETE /api/attendance/:id`

```sql
DELETE FROM attendance
WHERE attendance_id = $1
RETURNING attendance_id
```

---

## Subjects

### SUB-01

**Purpose:** List / search subjects.

**Endpoint:** `GET /api/subjects`

```sql
SELECT subject_id, subject_code, subject_name
FROM subject
WHERE ($1::text IS NULL
       OR subject_code ILIKE '%' || $1::text || '%'
       OR subject_name ILIKE '%' || $1::text || '%')
ORDER BY subject_code
```

### SUB-02

**Purpose:** Fetch one subject.

**Endpoint:** `GET /api/subjects/:id`

```sql
SELECT subject_id, subject_code, subject_name
FROM subject
WHERE subject_id = $1
```

### SUB-03

**Purpose:** Add a subject.

**Endpoint:** `POST /api/subjects`

```sql
INSERT INTO subject (subject_code, subject_name)
VALUES ($1, $2)
RETURNING *
```

### SUB-04

**Purpose:** Edit a subject.

**Endpoint:** `PUT /api/subjects/:id`

```sql
UPDATE subject
SET subject_code = $2, subject_name = $3
WHERE subject_id = $1
RETURNING *
```

### SUB-05

**Purpose:** Delete a subject (blocked if assessments use it).

**Endpoint:** `DELETE /api/subjects/:id`

```sql
DELETE FROM subject
WHERE subject_id = $1
RETURNING subject_id
```

---

## Assessments

### ASM-01

**Purpose:** List assessments with section, subject, teacher and how many results are entered; filter by section, subject, teacher, year or type.

**Endpoint:** `GET /api/assessments`

```sql
SELECT a.assessment_id, a.class_section_id, cs.grade, cs.section_name, cs.academic_year,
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
JOIN teacher t        ON t.teacher_id = a.teacher_id
WHERE ($1::bigint IS NULL OR a.class_section_id = $1::bigint)
  AND ($2::bigint IS NULL OR a.subject_id = $2::bigint)
  AND ($3::bigint IS NULL OR a.teacher_id = $3::bigint)
  AND ($4::text   IS NULL OR cs.academic_year = $4::text)
  AND ($5::text   IS NULL OR a.assessment_type = $5::text)
ORDER BY a.assessment_date DESC, a.assessment_id DESC
```

### ASM-02

**Purpose:** Fetch one assessment.

**Endpoint:** `GET /api/assessments/:id`

```sql
SELECT a.assessment_id, a.class_section_id, cs.grade, cs.section_name, cs.academic_year,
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
JOIN teacher t        ON t.teacher_id = a.teacher_id
WHERE a.assessment_id = $1
```

### ASM-03

**Purpose:** Create an assessment for a section / subject / teacher.

**Endpoint:** `POST /api/assessments`

```sql
INSERT INTO assessment (class_section_id, subject_id, teacher_id,
                        assessment_name, assessment_type, assessment_date, total_marks)
VALUES ($1, $2, $3, $4, $5, $6, $7)
RETURNING assessment_id
```

### ASM-04

**Purpose:** Edit an assessment.

**Endpoint:** `PUT /api/assessments/:id`

```sql
UPDATE assessment
SET class_section_id = $2, subject_id = $3, teacher_id = $4,
    assessment_name = $5, assessment_type = $6,
    assessment_date = $7, total_marks = $8
WHERE assessment_id = $1
RETURNING assessment_id
```

### ASM-05

**Purpose:** Delete an assessment (blocked once results exist).

**Endpoint:** `DELETE /api/assessments/:id`

```sql
DELETE FROM assessment
WHERE assessment_id = $1
RETURNING assessment_id
```

---

## Academic Results

### ASM-06

**Purpose:** Mark-entry sheet: every student of the assessment's section with the marks already entered (NULL when not yet entered).

**Endpoint:** `GET /api/assessments/:id/results`

```sql
SELECT e.enrollment_id, s.student_id, s.registration_no, s.first_name, s.last_name,
       ar.result_id, ar.obtained_marks, ar.remarks, a.total_marks
FROM assessment a
JOIN enrollment e ON e.class_section_id = a.class_section_id
JOIN student s    ON s.student_id = e.student_id
LEFT JOIN academic_result ar
       ON ar.enrollment_id = e.enrollment_id
      AND ar.assessment_id = a.assessment_id
WHERE a.assessment_id = $1
  AND (e.status = 'Active' OR ar.result_id IS NOT NULL)
ORDER BY s.registration_no
```

### RES-01

**Purpose:** Paginated list of results with student, subject, assessment and percentage; filter by assessment, student, section or subject.

**Endpoint:** `GET /api/results`

```sql
SELECT ar.result_id, ar.enrollment_id, ar.assessment_id,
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
LIMIT $5 OFFSET $6
```

### RES-02

**Purpose:** Create or update a result by calling the stored procedure save_academic_result (an upsert). The trigger trg_validate_academic_result checks section match and marks <= total.

**Endpoint:** `POST /api/results  |  POST /api/results/bulk`

**Database objects:** PROCEDURE save_academic_result + TRIGGER trg_validate_academic_result

```sql
CALL save_academic_result($1::bigint, $2::bigint, $3::numeric, $4::text)
```

### RES-03

**Purpose:** Read back the saved result row.

**Endpoint:** `POST /api/results`

```sql
SELECT result_id, enrollment_id, assessment_id, obtained_marks, remarks
FROM academic_result
WHERE enrollment_id = $1 AND assessment_id = $2
```

### RES-04

**Purpose:** Delete a result.

**Endpoint:** `DELETE /api/results/:id`

```sql
DELETE FROM academic_result
WHERE result_id = $1
RETURNING result_id
```

---

## Reports

### REP-01

**Purpose:** Attendance percentage of every student, from the vw_student_attendance view; filter by year, grade, section, registration no. or enrollment status.

**Endpoint:** `GET /api/reports/attendance-summary`

```sql
SELECT v.*, e.status AS enrollment_status
FROM vw_student_attendance v
JOIN enrollment e ON e.enrollment_id = v.enrollment_id
WHERE ($1::text IS NULL OR v.academic_year = $1::text)
  AND ($2::text IS NULL OR v.grade = $2::text)
  AND ($3::text IS NULL OR v.section_name = $3::text)
  AND ($4::text IS NULL OR v.registration_no = $4::text)
  AND ($5::text IS NULL OR e.status = $5::text)
ORDER BY v.academic_year DESC, v.grade, v.section_name, v.registration_no
```

### REP-02

**Purpose:** Attendance rate per class section (aggregates vw_student_attendance) and how many students are below the threshold.

**Endpoint:** `GET /api/reports/section-attendance`

```sql
SELECT v.academic_year, v.grade, v.section_name,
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
ORDER BY v.academic_year DESC, v.grade, v.section_name
```

### REP-03

**Purpose:** Students below their section's attendance threshold (vw_low_attendance) with the shortfall and parent-contact follow-up status.

**Endpoint:** `GET /api/reports/low-attendance`

```sql
SELECT v.enrollment_id, v.student_id, v.registration_no, v.first_name, v.last_name,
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
ORDER BY shortfall DESC, v.registration_no
```

### REP-04

**Purpose:** Instructional days with no attendance entry for an Active student (vw_missing_attendance), paginated.

**Endpoint:** `GET /api/reports/missing-attendance`

```sql
SELECT enrollment_id, registration_no, first_name, last_name,
       grade, section_name, school_date,
       COUNT(*) OVER() AS total_count
FROM vw_missing_attendance
WHERE ($1::text IS NULL OR grade = $1::text)
  AND ($2::text IS NULL OR section_name = $2::text)
  AND ($3::date IS NULL OR school_date >= $3::date)
  AND ($4::date IS NULL OR school_date <= $4::date)
ORDER BY school_date DESC, grade, section_name, registration_no
LIMIT $5 OFFSET $6
```

### REP-05

**Purpose:** Academic history across all years (vw_student_academic_history) with percentage; filter by registration no. and/or year.

**Endpoint:** `GET /api/reports/academic-history`

```sql
SELECT h.*,
       ROUND(100.0 * h.obtained_marks / h.total_marks, 2) AS percentage
FROM vw_student_academic_history h
WHERE ($1::text IS NULL OR h.registration_no = $1::text)
  AND ($2::text IS NULL OR h.academic_year = $2::text)
ORDER BY h.registration_no, h.academic_year DESC, h.assessment_date DESC, h.subject_name
```

### REP-06

**Purpose:** Class performance per assessment: results entered, average / lowest / highest marks and average percentage.

**Endpoint:** `GET /api/reports/assessment-performance`

```sql
SELECT a.assessment_id, a.assessment_name, a.assessment_type, a.assessment_date,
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
ORDER BY a.assessment_date DESC, a.assessment_id DESC
```

---

## Class Sections

### SEC-01

**Purpose:** List class sections with live enrolled count and free seats; filter by academic year and grade.

**Endpoint:** `GET /api/class-sections`

```sql
SELECT cs.class_section_id, cs.grade, cs.section_name, cs.academic_year,
       cs.capacity, cs.attendance_threshold,
       COUNT(e.enrollment_id) FILTER (WHERE e.status = 'Active') AS enrolled_count,
       cs.capacity - COUNT(e.enrollment_id) FILTER (WHERE e.status = 'Active') AS seats_available
FROM class_section cs
LEFT JOIN enrollment e ON e.class_section_id = cs.class_section_id
WHERE ($1::text IS NULL OR cs.academic_year = $1::text)
  AND ($2::text IS NULL OR cs.grade = $2::text)
GROUP BY cs.class_section_id
ORDER BY cs.academic_year DESC,
         NULLIF(regexp_replace(cs.grade, '\D', '', 'g'), '')::int,
         cs.grade, cs.section_name
```

### SEC-02

**Purpose:** Fetch one class section with enrolled count and free seats.

**Endpoint:** `GET /api/class-sections/:id`

```sql
SELECT cs.class_section_id, cs.grade, cs.section_name, cs.academic_year,
       cs.capacity, cs.attendance_threshold,
       COUNT(e.enrollment_id) FILTER (WHERE e.status = 'Active') AS enrolled_count,
       cs.capacity - COUNT(e.enrollment_id) FILTER (WHERE e.status = 'Active') AS seats_available
FROM class_section cs
LEFT JOIN enrollment e ON e.class_section_id = cs.class_section_id
WHERE cs.class_section_id = $1
GROUP BY cs.class_section_id
```

### SEC-03

**Purpose:** Create a class section. attendance_threshold defaults to 85%.

**Endpoint:** `POST /api/class-sections`

```sql
INSERT INTO class_section (grade, section_name, academic_year, capacity, attendance_threshold)
VALUES ($1, $2, $3, $4, COALESCE($5::numeric, 85.00))
RETURNING *
```

### SEC-04

**Purpose:** Edit a class section (capacity, attendance threshold ...).

**Endpoint:** `PUT /api/class-sections/:id`

```sql
UPDATE class_section
SET grade                = $2,
    section_name         = $3,
    academic_year        = $4,
    capacity             = $5,
    attendance_threshold = COALESCE($6::numeric, attendance_threshold)
WHERE class_section_id = $1
RETURNING *
```

### SEC-05

**Purpose:** Delete a class section (blocked while enrollments / assessments reference it).

**Endpoint:** `DELETE /api/class-sections/:id`

```sql
DELETE FROM class_section
WHERE class_section_id = $1
RETURNING class_section_id
```

### SEC-06

**Purpose:** Class roster: students enrolled in a section (Active by default).

**Endpoint:** `GET /api/class-sections/:id/students`

```sql
SELECT e.enrollment_id, s.student_id, s.registration_no, s.first_name, s.last_name,
       e.enrollment_date, e.status, e.parent_contact_status, e.parent_contact_date
FROM enrollment e
JOIN student s ON s.student_id = e.student_id
WHERE e.class_section_id = $1
  AND ($2::text IS NULL OR e.status = $2::text)
ORDER BY s.registration_no
```

---

## Teachers

### TCH-01

**Purpose:** List / search teachers (also feeds the "marked by" and assessment teacher dropdowns).

**Endpoint:** `GET /api/teachers`

```sql
SELECT teacher_id, first_name, last_name, email, contact_number
FROM teacher
WHERE ($1::text IS NULL
       OR first_name ILIKE '%' || $1::text || '%'
       OR last_name  ILIKE '%' || $1::text || '%'
       OR email      ILIKE '%' || $1::text || '%')
ORDER BY first_name, last_name
```

### TCH-02

**Purpose:** Fetch one teacher.

**Endpoint:** `GET /api/teachers/:id`

```sql
SELECT teacher_id, first_name, last_name, email, contact_number
FROM teacher
WHERE teacher_id = $1
```

### TCH-03

**Purpose:** Add a teacher.

**Endpoint:** `POST /api/teachers`

```sql
INSERT INTO teacher (first_name, last_name, email, contact_number)
VALUES ($1, $2, $3, $4)
RETURNING *
```

### TCH-04

**Purpose:** Edit a teacher.

**Endpoint:** `PUT /api/teachers/:id`

```sql
UPDATE teacher
SET first_name = $2, last_name = $3, email = $4, contact_number = $5
WHERE teacher_id = $1
RETURNING *
```

### TCH-05

**Purpose:** Delete a teacher (blocked if they own assessments or attendance records).

**Endpoint:** `DELETE /api/teachers/:id`

```sql
DELETE FROM teacher
WHERE teacher_id = $1
RETURNING teacher_id
```

---

## Settings

### CAL-02

**Purpose:** All academic years that exist (used for filter dropdowns).

**Endpoint:** `GET /api/academic-years`

```sql
SELECT academic_year FROM class_section
UNION
SELECT academic_year FROM school_day
ORDER BY academic_year DESC
```

### CAL-03

**Purpose:** School calendar for a year / date range.

**Endpoint:** `GET /api/school-days`

```sql
SELECT school_day_id, academic_year, school_date, is_instructional, description
FROM school_day
WHERE ($1::text    IS NULL OR academic_year = $1::text)
  AND ($2::date    IS NULL OR school_date >= $2::date)
  AND ($3::date    IS NULL OR school_date <= $3::date)
  AND ($4::boolean IS NULL OR is_instructional = $4::boolean)
ORDER BY school_date
```

### CAL-04

**Purpose:** Fetch one calendar day.

**Endpoint:** `PUT|DELETE /api/school-days/:id`

```sql
SELECT school_day_id, academic_year, school_date, is_instructional, description
FROM school_day
WHERE school_day_id = $1
```

### CAL-05

**Purpose:** Add one calendar day.

**Endpoint:** `POST /api/school-days`

```sql
INSERT INTO school_day (academic_year, school_date, is_instructional, description)
VALUES ($1, $2::date, COALESCE($3::boolean, TRUE), $4)
RETURNING *
```

### CAL-06

**Purpose:** Generate a date range: Monday-Friday are instructional, weekends and listed holidays are not. Existing dates are skipped.

**Endpoint:** `POST /api/school-days/generate`

```sql
INSERT INTO school_day (academic_year, school_date, is_instructional, description)
SELECT $1::varchar,
       g.d::date,
       (EXTRACT(ISODOW FROM g.d) BETWEEN 1 AND 5
        AND NOT (g.d::date = ANY($4::date[]))),
       CASE WHEN g.d::date = ANY($4::date[]) THEN 'Holiday'
            WHEN EXTRACT(ISODOW FROM g.d) IN (6, 7) THEN 'Weekend' END
FROM generate_series($2::date, $3::date, INTERVAL '1 day') AS g(d)
ON CONFLICT (academic_year, school_date) DO NOTHING
RETURNING school_day_id
```

### CAL-07

**Purpose:** Mark a day instructional / non-instructional or change its description. A day that already has attendance cannot be switched to non-instructional.

**Endpoint:** `PUT /api/school-days/:id`

```sql
UPDATE school_day sd
SET is_instructional = $2::boolean,
    description = $3
WHERE sd.school_day_id = $1
  AND ($2::boolean = TRUE OR NOT EXISTS (
    SELECT 1
    FROM attendance a
    JOIN enrollment e     ON e.enrollment_id = a.enrollment_id
    JOIN class_section cs ON cs.class_section_id = e.class_section_id
    WHERE cs.academic_year = sd.academic_year
      AND a.attendance_date = sd.school_date
))
RETURNING sd.school_day_id, sd.academic_year, sd.school_date, sd.is_instructional, sd.description
```

### CAL-08

**Purpose:** Remove a calendar day, unless attendance has already been recorded on it.

**Endpoint:** `DELETE /api/school-days/:id`

```sql
DELETE FROM school_day sd
WHERE sd.school_day_id = $1
  AND NOT EXISTS (
    SELECT 1
    FROM attendance a
    JOIN enrollment e     ON e.enrollment_id = a.enrollment_id
    JOIN class_section cs ON cs.class_section_id = e.class_section_id
    WHERE cs.academic_year = sd.academic_year
      AND a.attendance_date = sd.school_date
)
RETURNING sd.school_day_id
```