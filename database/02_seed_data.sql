
-- ============================================================
-- CS 341 DATABASE SYSTEMS - FALL 2026
-- Student Academic Records and Attendance Management System
-- File: 02_seed_data.sql
-- Purpose: Insert sample data for development and testing
-- ============================================================

BEGIN;

-- ============================================================
-- 1. SCHOOL CALENDAR
-- Academic year: 2026-27
-- Nov 2-13, 2026
-- Weekends and Nov 9 are non-instructional.
-- ============================================================
INSERT INTO school_day (
    academic_year,
    school_date,
    is_instructional
)
SELECT
    '2026-27',
    d::DATE,
    (
        EXTRACT(ISODOW FROM d) BETWEEN 1 AND 5
        AND d::DATE <> DATE '2026-11-09'
    )
FROM generate_series(
    DATE '2026-11-02',
    DATE '2026-11-13',
    INTERVAL '1 day'
) AS dates(d);


-- ============================================================
-- 2. STUDENTS
-- ============================================================

INSERT INTO student (
    registration_no,
    first_name,
    last_name,
    date_of_birth,
    gender,
    admission_date,
    guardian_name,
    guardian_contact
)
VALUES
('STU-1001', 'Ali',     'Khan',     '2012-03-15', 'Male',   '2024-08-01', 'Ahmed Khan',   '03001234567'),
('STU-1002', 'Sara',    'Ahmed',    '2012-06-21', 'Female', '2024-08-01', 'Usman Ahmed',  '03011234567'),
('STU-1003', 'Hamza',   'Malik',    '2012-01-10', 'Male',   '2024-08-01', 'Bilal Malik',  '03021234567'),
('STU-1004', 'Ayesha',  'Sheikh',   '2012-09-05', 'Female', '2024-08-01', 'Imran Sheikh', '03031234567'),
('STU-1005', 'Zain',    'Raza',     '2011-11-18', 'Male',   '2023-08-01', 'Rashid Raza',  '03041234567'),
('STU-1006', 'Mariam',  'Ali',      '2011-04-12', 'Female', '2023-08-01', 'Kamran Ali',   '03051234567');


-- ============================================================
-- 3. TEACHERS
-- ============================================================

INSERT INTO teacher (
    first_name,
    last_name,
    email,
    contact_number
)
VALUES
('Ahmed', 'Hassan', 'ahmed.hassan@school.edu', '03101234567'),
('Fatima', 'Noor',  'fatima.noor@school.edu',  '03111234567'),
('Usman', 'Khalid', 'usman.khalid@school.edu', '03121234567');


-- ============================================================
-- 4. SUBJECTS
-- ============================================================

INSERT INTO subject (
    subject_code,
    subject_name
)
VALUES
('ENG101', 'English'),
('MTH101', 'Mathematics'),
('SCI101', 'Science'),
('URD101', 'Urdu');


-- ============================================================
-- 5. CLASS SECTIONS
-- ============================================================

-- ============================================================
INSERT INTO class_section (
    grade,
    section_name,
    academic_year,
    capacity,
    attendance_threshold
)
VALUES
('8', 'A', '2025-26', 30, 75.00),
('9', 'A', '2026-27', 30, 75.00),
('9', 'B', '2026-27', 30, 75.00),
('10', 'A', '2026-27', 30, 80.00);


-- 6. ENROLLMENTS
-- One historical enrollment and six current enrollments.
-- ============================================================

INSERT INTO enrollment (
    student_id,
    class_section_id,
    enrollment_date,
    status,
    parent_contact_status,
    parent_contact_date
)
SELECT
    s.student_id,
    cs.class_section_id,
    v.enrollment_date::DATE,
    v.status,
    v.parent_contact_status,
    v.parent_contact_date::DATE
FROM (
    VALUES
    ('STU-1001', '8',  'A', '2025-26', '2025-08-01', 'Completed', 'Not Required', NULL),
    ('STU-1001', '9',  'A', '2026-27', '2026-08-01', 'Active',    'Not Required', NULL),
    ('STU-1002', '9',  'A', '2026-27', '2026-08-01', 'Active',    'Not Required', NULL),
    ('STU-1003', '9',  'A', '2026-27', '2026-08-01', 'Active',    'Not Required', NULL),
    ('STU-1004', '9',  'A', '2026-27', '2026-08-01', 'Active',    'Contacted',    '2026-11-11'),
    ('STU-1005', '9',  'B', '2026-27', '2026-08-01', 'Active',    'Not Required', NULL),
    ('STU-1006', '10', 'A', '2026-27', '2026-08-01', 'Active',    'Pending',      NULL)
) AS v(
    registration_no,
    grade,
    section_name,
    academic_year,
    enrollment_date,
    status,
    parent_contact_status,
    parent_contact_date
)
JOIN student s
    ON s.registration_no = v.registration_no
JOIN class_section cs
    ON cs.grade = v.grade
    AND cs.section_name = v.section_name
    AND cs.academic_year = v.academic_year;


-- ============================================================
-- 7. ASSESSMENTS
-- ============================================================

INSERT INTO assessment (
    class_section_id,
    subject_id,
    teacher_id,
    assessment_name,
    assessment_type,
    assessment_date,
    total_marks
)
SELECT
    cs.class_section_id,
    sub.subject_id,
    t.teacher_id,
    v.assessment_name,
    v.assessment_type,
    v.assessment_date::DATE,
    v.total_marks
FROM (
    VALUES
    ('9',  'A', '2026-27', 'ENG101', 'English Midterm', 'Midterm', '2026-11-16', 100.00, 'ahmed.hassan@school.edu'),
    ('9',  'A', '2026-27', 'MTH101', 'Math Midterm',    'Midterm', '2026-11-17', 100.00, 'fatima.noor@school.edu'),
    ('9',  'B', '2026-27', 'ENG101', 'English Midterm', 'Midterm', '2026-11-16', 100.00, 'ahmed.hassan@school.edu'),
    ('10', 'A', '2026-27', 'MTH101', 'Math Midterm',    'Midterm', '2026-11-17', 100.00, 'fatima.noor@school.edu')
) AS v(
    grade,
    section_name,
    academic_year,
    subject_code,
    assessment_name,
    assessment_type,
    assessment_date,
    total_marks,
    teacher_email
)
JOIN class_section cs
    ON cs.grade = v.grade
    AND cs.section_name = v.section_name
    AND cs.academic_year = v.academic_year
JOIN subject sub
    ON sub.subject_code = v.subject_code
JOIN teacher t
    ON t.email = v.teacher_email;


-- ============================================================
-- 8. ACADEMIC RESULTS
-- ============================================================

INSERT INTO academic_result (
    enrollment_id,
    assessment_id,
    obtained_marks,
    remarks
)
SELECT
    e.enrollment_id,
    a.assessment_id,
    v.obtained_marks,
    v.remarks
FROM (
    VALUES
    ('STU-1001', '9', 'A', 'English Midterm', 86.00, 'Good performance'),
    ('STU-1001', '9', 'A', 'Math Midterm',    91.00, 'Excellent performance'),

    ('STU-1002', '9', 'A', 'English Midterm', 74.00, 'Satisfactory'),
    ('STU-1002', '9', 'A', 'Math Midterm',    80.00, 'Good performance'),

    ('STU-1003', '9', 'A', 'English Midterm', 90.00, 'Excellent'),
    ('STU-1003', '9', 'A', 'Math Midterm',    88.00, 'Very good'),

    ('STU-1004', '9', 'A', 'English Midterm', 45.00, 'Needs improvement'),
    ('STU-1004', '9', 'A', 'Math Midterm',    52.00, 'Needs improvement'),

    ('STU-1005', '9', 'B', 'English Midterm', 79.00, 'Good performance'),

    ('STU-1006', '10', 'A', 'Math Midterm',   84.00, 'Very good')
) AS v(
    registration_no,
    grade,
    section_name,
    assessment_name,
    obtained_marks,
    remarks
)
JOIN student s
    ON s.registration_no = v.registration_no
JOIN class_section cs
    ON cs.grade = v.grade
    AND cs.section_name = v.section_name
    AND cs.academic_year = '2026-27'
JOIN enrollment e
    ON e.student_id = s.student_id
    AND e.class_section_id = cs.class_section_id
JOIN assessment a
    ON a.class_section_id = cs.class_section_id
    AND a.assessment_name = v.assessment_name;


-- ============================================================
-- 9. ATTENDANCE
-- Nine instructional days.
-- STU-1004 has low attendance.
-- STU-1006 has one deliberately missing attendance entry.
-- Present and Late both count as attended days.
-- ============================================================

INSERT INTO attendance (
    enrollment_id,
    attendance_date,
    status,
    marked_by_teacher_id,
    marked_at,
    remarks
)
SELECT
    e.enrollment_id,
    sd.school_date,
    CASE
        -- Student with low attendance: 3 Present, 6 Absent
        WHEN s.registration_no = 'STU-1004'
             AND sd.school_date IN (
                 DATE '2026-11-02',
                 DATE '2026-11-03',
                 DATE '2026-11-04',
                 DATE '2026-11-05',
                 DATE '2026-11-06',
                 DATE '2026-11-10'
             )
            THEN 'Absent'

        WHEN s.registration_no = 'STU-1004'
            THEN 'Present'

        -- Other sample attendance patterns
        WHEN s.registration_no = 'STU-1001'
             AND sd.school_date = DATE '2026-11-05'
            THEN 'Late'

        WHEN s.registration_no = 'STU-1002'
             AND sd.school_date = DATE '2026-11-04'
            THEN 'Absent'

        WHEN s.registration_no = 'STU-1003'
             AND sd.school_date = DATE '2026-11-06'
            THEN 'Late'

        ELSE 'Present'
    END,

    CASE
        WHEN cs.grade = '10' THEN (
            SELECT teacher_id FROM teacher
            WHERE email = 'usman.khalid@school.edu'
        )
        WHEN cs.section_name = 'B' THEN (
            SELECT teacher_id FROM teacher
            WHERE email = 'fatima.noor@school.edu'
        )
        ELSE (
            SELECT teacher_id FROM teacher
            WHERE email = 'ahmed.hassan@school.edu'
        )
    END,

    CURRENT_TIMESTAMP,

    CASE
        WHEN s.registration_no = 'STU-1004'
            THEN 'Attendance follow-up required'
        WHEN s.registration_no = 'STU-1006'
            THEN 'Sample attendance record'
        ELSE NULL
    END

FROM enrollment e
JOIN student s
    ON s.student_id = e.student_id
JOIN class_section cs
    ON cs.class_section_id = e.class_section_id
JOIN school_day sd
    ON sd.academic_year = cs.academic_year
    AND sd.is_instructional = TRUE

WHERE e.status = 'Active'

-- Deliberately leave one record missing to test
-- the vw_missing_attendance view.
AND NOT (
    s.registration_no = 'STU-1006'
    AND sd.school_date = DATE '2026-11-12'
);


COMMIT;

-- ============================================================
-- END OF SAMPLE DATA SCRIPT
-- ============================================================
