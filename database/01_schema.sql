
-- =========================================================
-- CS 341 DATABASE SYSTEMS - FALL 2026
-- Student Academic Records and Attendance Management System
-- =========================================================

-- 1. CREATE DATABASE
-- Run this separately if the database does not exist:
-- CREATE DATABASE school_management;

-- Connect to school_management before running the rest.

-- =========================================================
-- 2. DROP EXISTING OBJECTS (FOR DEVELOPMENT/RESET ONLY)
-- =========================================================

DROP VIEW IF EXISTS vw_low_attendance CASCADE;
DROP VIEW IF EXISTS vw_student_attendance CASCADE;
DROP VIEW IF EXISTS vw_student_academic_history CASCADE;
DROP VIEW IF EXISTS vw_missing_attendance CASCADE;

DROP TABLE IF EXISTS attendance CASCADE;
DROP TABLE IF EXISTS academic_result CASCADE;
DROP TABLE IF EXISTS assessment CASCADE;
DROP TABLE IF EXISTS subject CASCADE;
DROP TABLE IF EXISTS teacher CASCADE;
DROP TABLE IF EXISTS enrollment CASCADE;
DROP TABLE IF EXISTS school_day CASCADE;
DROP TABLE IF EXISTS class_section CASCADE;
DROP TABLE IF EXISTS student CASCADE;

-- =========================================================
-- 3. STUDENT
-- =========================================================

CREATE TABLE student (
    student_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    registration_no VARCHAR(30) NOT NULL UNIQUE,

    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,

    date_of_birth DATE,
    gender VARCHAR(20),

    admission_date DATE NOT NULL DEFAULT CURRENT_DATE,

    guardian_name VARCHAR(150) NOT NULL,
    guardian_contact VARCHAR(30) NOT NULL,

    CONSTRAINT chk_student_gender
        CHECK (
            gender IS NULL OR
            gender IN ('Male', 'Female', 'Other')
        )
);

-- =========================================================
-- 4. CLASS_SECTION
-- =========================================================

CREATE TABLE class_section (
    class_section_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    grade VARCHAR(50) NOT NULL,
    section_name VARCHAR(20) NOT NULL,
    academic_year VARCHAR(20) NOT NULL,

    capacity INTEGER NOT NULL,

    attendance_threshold NUMERIC(5,2)
        NOT NULL DEFAULT 85.00,

    CONSTRAINT uq_class_section
        UNIQUE (grade, section_name, academic_year),

    CONSTRAINT chk_section_capacity
        CHECK (capacity > 0),

    CONSTRAINT chk_attendance_threshold
        CHECK (attendance_threshold BETWEEN 0 AND 100)
);

-- =========================================================
-- 5. TEACHER
-- =========================================================

CREATE TABLE teacher (
    teacher_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,

    email VARCHAR(150) NOT NULL UNIQUE,
    contact_number VARCHAR(30)
);

-- =========================================================
-- 6. SUBJECT
-- =========================================================

CREATE TABLE subject (
    subject_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    subject_code VARCHAR(30) NOT NULL UNIQUE,
    subject_name VARCHAR(100) NOT NULL
);

-- =========================================================
-- 7. ENROLLMENT
-- =========================================================

CREATE TABLE enrollment (
    enrollment_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    student_id BIGINT NOT NULL,
    class_section_id BIGINT NOT NULL,

    enrollment_date DATE NOT NULL DEFAULT CURRENT_DATE,

    status VARCHAR(20) NOT NULL DEFAULT 'Active',

    parent_contact_status VARCHAR(30)
        NOT NULL DEFAULT 'Not Required',

    parent_contact_date DATE,

    CONSTRAINT fk_enrollment_student
        FOREIGN KEY (student_id)
        REFERENCES student(student_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_enrollment_section
        FOREIGN KEY (class_section_id)
        REFERENCES class_section(class_section_id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_student_section
        UNIQUE (student_id, class_section_id),

    CONSTRAINT chk_enrollment_status
        CHECK (status IN ('Active', 'Completed', 'Withdrawn')),

    CONSTRAINT chk_parent_contact_status
        CHECK (
            parent_contact_status IN (
                'Not Required',
                'Pending',
                'Contacted'
            )
        ),

    CONSTRAINT chk_parent_contact_date
        CHECK (
            parent_contact_date IS NULL
            OR parent_contact_status = 'Contacted'
        )
);

-- =========================================================
-- 8. ASSESSMENT
-- =========================================================

CREATE TABLE assessment (
    assessment_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    class_section_id BIGINT NOT NULL,
    subject_id BIGINT NOT NULL,
    teacher_id BIGINT NOT NULL,

    assessment_name VARCHAR(150) NOT NULL,

    assessment_type VARCHAR(50) NOT NULL,

    assessment_date DATE NOT NULL,

    total_marks NUMERIC(8,2) NOT NULL,

    CONSTRAINT fk_assessment_section
        FOREIGN KEY (class_section_id)
        REFERENCES class_section(class_section_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_assessment_subject
        FOREIGN KEY (subject_id)
        REFERENCES subject(subject_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_assessment_teacher
        FOREIGN KEY (teacher_id)
        REFERENCES teacher(teacher_id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_total_marks
        CHECK (total_marks > 0)
);

-- =========================================================
-- 9. ACADEMIC_RESULT
-- =========================================================

CREATE TABLE academic_result (
    result_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    enrollment_id BIGINT NOT NULL,
    assessment_id BIGINT NOT NULL,

    obtained_marks NUMERIC(8,2) NOT NULL,

    remarks TEXT,

    CONSTRAINT fk_result_enrollment
        FOREIGN KEY (enrollment_id)
        REFERENCES enrollment(enrollment_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_result_assessment
        FOREIGN KEY (assessment_id)
        REFERENCES assessment(assessment_id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_enrollment_assessment
        UNIQUE (enrollment_id, assessment_id),

    CONSTRAINT chk_obtained_marks
        CHECK (obtained_marks >= 0)
);

-- =========================================================
-- 10. SCHOOL_DAY
-- Supporting academic calendar table
-- =========================================================

CREATE TABLE school_day (
    school_day_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    academic_year VARCHAR(20) NOT NULL,

    school_date DATE NOT NULL,

    is_instructional BOOLEAN NOT NULL DEFAULT TRUE,

    description VARCHAR(150),

    CONSTRAINT uq_school_date
        UNIQUE (academic_year, school_date)
);

-- =========================================================
-- 11. ATTENDANCE
-- =========================================================

CREATE TABLE attendance (
    attendance_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    enrollment_id BIGINT NOT NULL,

    attendance_date DATE NOT NULL,

    status VARCHAR(10) NOT NULL,

    marked_by_teacher_id BIGINT NOT NULL,

    marked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    remarks TEXT,

    CONSTRAINT fk_attendance_enrollment
        FOREIGN KEY (enrollment_id)
        REFERENCES enrollment(enrollment_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_attendance_teacher
        FOREIGN KEY (marked_by_teacher_id)
        REFERENCES teacher(teacher_id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_enrollment_attendance_date
        UNIQUE (enrollment_id, attendance_date),

    CONSTRAINT chk_attendance_status
        CHECK (status IN ('Present', 'Absent', 'Late'))
);

-- =========================================================
-- 12. CROSS-TABLE VALIDATION
-- A result must belong to an enrollment and assessment
-- from the same class section.
-- Also ensure obtained marks do not exceed total marks.
-- =========================================================

CREATE OR REPLACE FUNCTION validate_academic_result()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_enrollment_section BIGINT;
    v_assessment_section BIGINT;
    v_total_marks NUMERIC(8,2);
BEGIN
    SELECT class_section_id
    INTO v_enrollment_section
    FROM enrollment
    WHERE enrollment_id = NEW.enrollment_id;

    SELECT class_section_id, total_marks
    INTO v_assessment_section, v_total_marks
    FROM assessment
    WHERE assessment_id = NEW.assessment_id;

    IF v_enrollment_section IS NULL
       OR v_assessment_section IS NULL THEN
        RAISE EXCEPTION 'Invalid enrollment or assessment';
    END IF;

    IF v_enrollment_section <> v_assessment_section THEN
        RAISE EXCEPTION
            'Enrollment and assessment must belong to the same class section';
    END IF;

    IF NEW.obtained_marks > v_total_marks THEN
        RAISE EXCEPTION
            'Obtained marks cannot exceed total marks (%)',
            v_total_marks;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_academic_result
BEFORE INSERT OR UPDATE
ON academic_result
FOR EACH ROW
EXECUTE FUNCTION validate_academic_result();

-- =========================================================
-- 13. ATTENDANCE VALIDATION
-- Only instructional days can have attendance records.
-- The date must belong to the enrollment's academic year.
-- =========================================================

CREATE OR REPLACE FUNCTION validate_attendance_day()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_academic_year VARCHAR(20);
    v_is_instructional BOOLEAN;
BEGIN
    SELECT cs.academic_year
    INTO v_academic_year
    FROM enrollment e
    JOIN class_section cs
      ON cs.class_section_id = e.class_section_id
    WHERE e.enrollment_id = NEW.enrollment_id;

    IF v_academic_year IS NULL THEN
        RAISE EXCEPTION 'Invalid enrollment';
    END IF;

    SELECT is_instructional
    INTO v_is_instructional
    FROM school_day
    WHERE academic_year = v_academic_year
      AND school_date = NEW.attendance_date;

    IF NOT FOUND OR v_is_instructional IS NOT TRUE THEN
        RAISE EXCEPTION
            'Attendance can only be recorded on an instructional school day';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_attendance_day
BEFORE INSERT OR UPDATE
ON attendance
FOR EACH ROW
EXECUTE FUNCTION validate_attendance_day();

-- =========================================================
-- 14. STORED PROCEDURE: RECORD ATTENDANCE
-- =========================================================

CREATE OR REPLACE PROCEDURE record_attendance(
    p_enrollment_id BIGINT,
    p_attendance_date DATE,
    p_status VARCHAR(10),
    p_teacher_id BIGINT,
    p_remarks TEXT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO attendance (
        enrollment_id,
        attendance_date,
        status,
        marked_by_teacher_id,
        remarks
    )
    VALUES (
        p_enrollment_id,
        p_attendance_date,
        p_status,
        p_teacher_id,
        p_remarks
    );
END;
$$;

-- =========================================================
-- 15. STORED PROCEDURE: ENTER / UPDATE RESULT
-- =========================================================

CREATE OR REPLACE PROCEDURE save_academic_result(
    p_enrollment_id BIGINT,
    p_assessment_id BIGINT,
    p_obtained_marks NUMERIC(8,2),
    p_remarks TEXT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO academic_result (
        enrollment_id,
        assessment_id,
        obtained_marks,
        remarks
    )
    VALUES (
        p_enrollment_id,
        p_assessment_id,
        p_obtained_marks,
        p_remarks
    )
    ON CONFLICT (enrollment_id, assessment_id)
    DO UPDATE SET
        obtained_marks = EXCLUDED.obtained_marks,
        remarks = EXCLUDED.remarks;
END;
$$;

-- =========================================================
-- 16. STORED PROCEDURE: PROMOTE STUDENT
-- Preserves the previous enrollment.
-- =========================================================

CREATE OR REPLACE PROCEDURE promote_student(
    p_student_id BIGINT,
    p_new_class_section_id BIGINT,
    p_enrollment_date DATE DEFAULT CURRENT_DATE
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM enrollment
        WHERE student_id = p_student_id
          AND status = 'Active'
    ) THEN
        RAISE EXCEPTION
            'Student does not have an active enrollment';
    END IF;

    UPDATE enrollment
    SET status = 'Completed'
    WHERE student_id = p_student_id
      AND status = 'Active';

    INSERT INTO enrollment (
        student_id,
        class_section_id,
        enrollment_date,
        status
    )
    VALUES (
        p_student_id,
        p_new_class_section_id,
        p_enrollment_date,
        'Active'
    );
END;
$$;

-- =========================================================
-- 17. VIEW: STUDENT ATTENDANCE PERCENTAGE
-- Present and Late count as attended days.
-- =========================================================

CREATE OR REPLACE VIEW vw_student_attendance AS
SELECT
    e.enrollment_id,
    s.student_id,
    s.registration_no,
    s.first_name,
    s.last_name,
    cs.grade,
    cs.section_name,
    cs.academic_year,

    COUNT(a.attendance_id) AS recorded_days,

    COUNT(*) FILTER (
        WHERE a.status IN ('Present', 'Late')
    ) AS attended_days,

    COUNT(*) FILTER (
        WHERE a.status = 'Absent'
    ) AS absent_days,

    COUNT(sd.school_day_id) AS total_instructional_days,

    ROUND(
        100.0 *
        COUNT(*) FILTER (
            WHERE a.status IN ('Present', 'Late')
        ) /
        NULLIF(COUNT(sd.school_day_id), 0),
        2
    ) AS attendance_percentage,

    cs.attendance_threshold

FROM enrollment e

JOIN student s
    ON s.student_id = e.student_id

JOIN class_section cs
    ON cs.class_section_id = e.class_section_id

LEFT JOIN school_day sd
    ON sd.academic_year = cs.academic_year
   AND sd.is_instructional = TRUE
   AND sd.school_date <= CURRENT_DATE

LEFT JOIN attendance a
    ON a.enrollment_id = e.enrollment_id
   AND a.attendance_date = sd.school_date

GROUP BY
    e.enrollment_id,
    s.student_id,
    s.registration_no,
    s.first_name,
    s.last_name,
    cs.grade,
    cs.section_name,
    cs.academic_year,
    cs.attendance_threshold;

-- =========================================================
-- 18. VIEW: STUDENTS BELOW ATTENDANCE THRESHOLD
-- =========================================================

CREATE OR REPLACE VIEW vw_low_attendance AS
SELECT *
FROM vw_student_attendance
WHERE total_instructional_days > 0
  AND recorded_days = total_instructional_days
  AND attendance_percentage < attendance_threshold;

-- =========================================================
-- 19. VIEW: STUDENT ACADEMIC HISTORY
-- =========================================================

CREATE OR REPLACE VIEW vw_student_academic_history AS
SELECT
    s.registration_no,
    s.first_name,
    s.last_name,

    cs.grade,
    cs.section_name,
    cs.academic_year,

    sub.subject_name,
    sub.subject_code,

    ass.assessment_name,
    ass.assessment_type,
    ass.assessment_date,
    ass.total_marks,

    ar.obtained_marks

FROM academic_result ar

JOIN enrollment e
    ON e.enrollment_id = ar.enrollment_id

JOIN student s
    ON s.student_id = e.student_id

JOIN class_section cs
    ON cs.class_section_id = e.class_section_id

JOIN assessment ass
    ON ass.assessment_id = ar.assessment_id

JOIN subject sub
    ON sub.subject_id = ass.subject_id;

-- =========================================================
-- 20. VIEW: MISSING ATTENDANCE
-- Identifies instructional days without a recorded entry.
-- =========================================================

CREATE OR REPLACE VIEW vw_missing_attendance AS
SELECT
    e.enrollment_id,
    s.registration_no,
    s.first_name,
    s.last_name,
    cs.grade,
    cs.section_name,
    sd.school_date

FROM enrollment e

JOIN student s
    ON s.student_id = e.student_id

JOIN class_section cs
    ON cs.class_section_id = e.class_section_id

JOIN school_day sd
    ON sd.academic_year = cs.academic_year
   AND sd.is_instructional = TRUE
   AND sd.school_date <= CURRENT_DATE

LEFT JOIN attendance a
    ON a.enrollment_id = e.enrollment_id
   AND a.attendance_date = sd.school_date

WHERE e.status = 'Active'
  AND a.attendance_id IS NULL;

-- =========================================================
-- 21. INDEXES FOR COMMON SEARCHES
-- =========================================================

CREATE INDEX idx_student_registration
    ON student(registration_no);

CREATE INDEX idx_enrollment_student
    ON enrollment(student_id);

CREATE INDEX idx_enrollment_section
    ON enrollment(class_section_id);

CREATE INDEX idx_assessment_section
    ON assessment(class_section_id);

CREATE INDEX idx_result_enrollment
    ON academic_result(enrollment_id);

CREATE INDEX idx_attendance_date
    ON attendance(attendance_date);

CREATE INDEX idx_school_day_date
    ON school_day(academic_year, school_date);

-- =========================================================
-- END OF DATABASE SCRIPT
-- =========================================================
