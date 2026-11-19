
-- ============================================================
-- CS 341 DATABASE SYSTEMS - FALL 2026
-- Student Academic Records and Attendance Management System
-- File: 03_database_tests.sql
--
-- Purpose:
-- Test constraints, triggers, procedures and views.
--
-- IMPORTANT:
-- Test operations are rolled back individually.
-- Existing sample data is preserved.
-- ============================================================

DROP TABLE IF EXISTS pg_temp.db_test_results;

CREATE TEMP TABLE db_test_results (
    test_no SERIAL PRIMARY KEY,
    test_name VARCHAR(150),
    result VARCHAR(10),
    details TEXT
) ON COMMIT PRESERVE ROWS;


DO $$
DECLARE
    -- Sample record IDs
    v_student_1001 BIGINT;
    v_enrollment_1001 BIGINT;
    v_enrollment_1006 BIGINT;

    v_class_section_9a BIGINT;
    v_class_section_10a BIGINT;

    v_assessment_english BIGINT;
    v_assessment_10a BIGINT;

    v_teacher_id BIGINT;
    v_subject_id BIGINT;
    v_assessment_type VARCHAR;

    v_status VARCHAR(10);
    v_details TEXT;
    v_exists BOOLEAN;
    v_count INTEGER;
    v_percentage NUMERIC;
BEGIN

    -- ========================================================
    -- 0. PRE-TEST VALIDATION
    -- Ensure required sample records exist.
    -- ========================================================

    SELECT student_id
    INTO v_student_1001
    FROM student
    WHERE registration_no = 'STU-1001';

    SELECT e.enrollment_id
    INTO v_enrollment_1001
    FROM enrollment e
    JOIN student s ON s.student_id = e.student_id
    JOIN class_section cs
        ON cs.class_section_id = e.class_section_id
    WHERE s.registration_no = 'STU-1001'
      AND cs.grade = '9'
      AND cs.section_name = 'A'
      AND cs.academic_year = '2026-27'
      AND e.status = 'Active';

    SELECT e.enrollment_id
    INTO v_enrollment_1006
    FROM enrollment e
    JOIN student s ON s.student_id = e.student_id
    WHERE s.registration_no = 'STU-1006'
      AND e.status = 'Active';

    SELECT class_section_id
    INTO v_class_section_9a
    FROM class_section
    WHERE grade = '9'
      AND section_name = 'A'
      AND academic_year = '2026-27';

    SELECT class_section_id
    INTO v_class_section_10a
    FROM class_section
    WHERE grade = '10'
      AND section_name = 'A'
      AND academic_year = '2026-27';

    SELECT a.assessment_id
    INTO v_assessment_english
    FROM assessment a
    JOIN class_section cs
        ON cs.class_section_id = a.class_section_id
    WHERE cs.grade = '9'
      AND cs.section_name = 'A'
      AND cs.academic_year = '2026-27'
      AND a.assessment_name = 'English Midterm';

    SELECT a.assessment_id
    INTO v_assessment_10a
    FROM assessment a
    JOIN class_section cs
        ON cs.class_section_id = a.class_section_id
    WHERE cs.grade = '10'
      AND cs.section_name = 'A'
      AND cs.academic_year = '2026-27';

    SELECT teacher_id
    INTO v_teacher_id
    FROM teacher
    WHERE email = 'ahmed.hassan@school.edu';

    SELECT subject_id
    INTO v_subject_id
    FROM subject
    WHERE subject_code = 'ENG101';

    SELECT assessment_type
    INTO v_assessment_type
    FROM assessment
    LIMIT 1;

    IF v_student_1001 IS NULL
       OR v_enrollment_1001 IS NULL
       OR v_enrollment_1006 IS NULL
       OR v_class_section_9a IS NULL
       OR v_class_section_10a IS NULL
       OR v_assessment_english IS NULL
       OR v_assessment_10a IS NULL
       OR v_teacher_id IS NULL
       OR v_subject_id IS NULL
    THEN
        RAISE EXCEPTION
            'Pre-test validation failed. Required sample records are missing.';
    END IF;


    -- ========================================================
    -- 1. UNIQUE CONSTRAINT: STUDENT REGISTRATION NUMBER
    -- ========================================================

    v_status := 'FAIL';
    v_details := 'Duplicate registration number was accepted.';

    BEGIN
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
        SELECT
            registration_no,
            first_name,
            last_name,
            date_of_birth,
            gender,
            admission_date,
            guardian_name,
            guardian_contact
        FROM student
        LIMIT 1;

        RAISE EXCEPTION USING
            ERRCODE = 'ZX001',
            MESSAGE = 'Rollback successful test operation';

    EXCEPTION
        WHEN unique_violation THEN
            v_status := 'PASS';
            v_details := 'Duplicate registration number rejected.';
        WHEN SQLSTATE 'ZX001' THEN
            NULL;
        WHEN OTHERS THEN
            v_details := SQLERRM;
    END;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'Duplicate student registration number',
            v_status, v_details);


    -- ========================================================
    -- 2. UNIQUE CONSTRAINT: CLASS SECTION
    -- ========================================================

    v_status := 'FAIL';
    v_details := 'Duplicate class section was accepted.';

    BEGIN
        INSERT INTO class_section (
            grade,
            section_name,
            academic_year,
            capacity,
            attendance_threshold
        )
        SELECT
            grade,
            section_name,
            academic_year,
            capacity,
            attendance_threshold
        FROM class_section
        LIMIT 1;

        RAISE EXCEPTION USING
            ERRCODE = 'ZX001',
            MESSAGE = 'Rollback successful test operation';

    EXCEPTION
        WHEN unique_violation THEN
            v_status := 'PASS';
            v_details := 'Duplicate grade, section and academic year rejected.';
        WHEN SQLSTATE 'ZX001' THEN
            NULL;
        WHEN OTHERS THEN
            v_details := SQLERRM;
    END;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'Duplicate class section',
            v_status, v_details);


    -- ========================================================
    -- 3. UNIQUE CONSTRAINT: ENROLLMENT
    -- ========================================================

    v_status := 'FAIL';
    v_details := 'Duplicate enrollment was accepted.';

    BEGIN
        INSERT INTO enrollment (
            student_id,
            class_section_id,
            enrollment_date,
            status,
            parent_contact_status,
            parent_contact_date
        )
        SELECT
            student_id,
            class_section_id,
            enrollment_date,
            status,
            parent_contact_status,
            parent_contact_date
        FROM enrollment
        LIMIT 1;

        RAISE EXCEPTION USING
            ERRCODE = 'ZX001',
            MESSAGE = 'Rollback successful test operation';

    EXCEPTION
        WHEN unique_violation THEN
            v_status := 'PASS';
            v_details := 'Duplicate student and class enrollment rejected.';
        WHEN SQLSTATE 'ZX001' THEN
            NULL;
        WHEN OTHERS THEN
            v_details := SQLERRM;
    END;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'Duplicate enrollment',
            v_status, v_details);


    -- ========================================================
    -- 4. UNIQUE CONSTRAINT: ACADEMIC RESULT
    -- ========================================================

    v_status := 'FAIL';
    v_details := 'Duplicate academic result was accepted.';

    BEGIN
        INSERT INTO academic_result (
            enrollment_id,
            assessment_id,
            obtained_marks,
            remarks
        )
        SELECT
            enrollment_id,
            assessment_id,
            obtained_marks,
            remarks
        FROM academic_result
        LIMIT 1;

        RAISE EXCEPTION USING
            ERRCODE = 'ZX001',
            MESSAGE = 'Rollback successful test operation';

    EXCEPTION
        WHEN unique_violation THEN
            v_status := 'PASS';
            v_details := 'Duplicate enrollment and assessment result rejected.';
        WHEN SQLSTATE 'ZX001' THEN
            NULL;
        WHEN OTHERS THEN
            v_details := SQLERRM;
    END;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'Duplicate academic result',
            v_status, v_details);


    -- ========================================================
    -- 5. FOREIGN KEY CONSTRAINT
    -- ========================================================

    v_status := 'FAIL';
    v_details := 'Invalid subject foreign key was accepted.';

    BEGIN
        INSERT INTO assessment (
            class_section_id,
            subject_id,
            teacher_id,
            assessment_name,
            assessment_type,
            assessment_date,
            total_marks
        )
        VALUES (
            v_class_section_9a,
            -999999,
            v_teacher_id,
            'FK TEST',
            v_assessment_type,
            DATE '2026-11-18',
            100
        );

        RAISE EXCEPTION USING
            ERRCODE = 'ZX001',
            MESSAGE = 'Rollback successful test operation';

    EXCEPTION
        WHEN foreign_key_violation THEN
            v_status := 'PASS';
            v_details := 'Invalid subject reference rejected.';
        WHEN SQLSTATE 'ZX001' THEN
            NULL;
        WHEN OTHERS THEN
            v_details := SQLERRM;
    END;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'Invalid foreign key',
            v_status, v_details);


    -- ========================================================
    -- 6. CHECK CONSTRAINT: ASSESSMENT TOTAL MARKS
    -- ========================================================

    v_status := 'FAIL';
    v_details := 'Zero total marks was accepted.';

    BEGIN
        INSERT INTO assessment (
            class_section_id,
            subject_id,
            teacher_id,
            assessment_name,
            assessment_type,
            assessment_date,
            total_marks
        )
        VALUES (
            v_class_section_9a,
            v_subject_id,
            v_teacher_id,
            'INVALID MARKS TEST',
            v_assessment_type,
            DATE '2026-11-18',
            0
        );

        RAISE EXCEPTION USING
            ERRCODE = 'ZX001',
            MESSAGE = 'Rollback successful test operation';

    EXCEPTION
        WHEN check_violation THEN
            v_status := 'PASS';
            v_details := 'Zero total marks rejected.';
        WHEN SQLSTATE 'ZX001' THEN
            NULL;
        WHEN OTHERS THEN
            v_details := SQLERRM;
    END;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'Assessment total marks CHECK constraint',
            v_status, v_details);


    -- ========================================================
    -- 7. CHECK CONSTRAINT: ATTENDANCE STATUS
    -- ========================================================

    v_status := 'FAIL';
    v_details := 'Invalid attendance status was accepted.';

    BEGIN
        INSERT INTO attendance (
            enrollment_id,
            attendance_date,
            status,
            marked_by_teacher_id,
            remarks
        )
        VALUES (
            v_enrollment_1006,
            DATE '2026-11-12',
            'Excused',
            v_teacher_id,
            'Invalid status test'
        );

        RAISE EXCEPTION USING
            ERRCODE = 'ZX001',
            MESSAGE = 'Rollback successful test operation';

    EXCEPTION
        WHEN check_violation THEN
            v_status := 'PASS';
            v_details := 'Invalid attendance status rejected.';
        WHEN SQLSTATE 'ZX001' THEN
            NULL;
        WHEN OTHERS THEN
            v_details := SQLERRM;
    END;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'Attendance status CHECK constraint',
            v_status, v_details);


    -- ========================================================
    -- 8. PROCEDURE: RECORD ATTENDANCE SUCCESSFULLY
    -- STU-1006 has a deliberately missing Nov 12 record.
    -- ========================================================

    v_status := 'FAIL';
    v_details := 'Valid attendance could not be recorded.';

    BEGIN
        CALL record_attendance(
            v_enrollment_1006,
            DATE '2026-11-12',
            'Present',
            v_teacher_id,
            'Database testing'
        );

        v_status := 'PASS';
        v_details := 'Valid attendance procedure executed successfully.';

        RAISE EXCEPTION USING
            ERRCODE = 'ZX001',
            MESSAGE = 'Rollback successful test operation';

    EXCEPTION
        WHEN SQLSTATE 'ZX001' THEN
            NULL;
        WHEN OTHERS THEN
            v_status := 'FAIL';
            v_details := SQLERRM;
    END;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'record_attendance: valid attendance',
            v_status, v_details);


    -- ========================================================
    -- 9. PROCEDURE: DUPLICATE ATTENDANCE
    -- Nov 2 already has an attendance record for STU-1001.
    -- ========================================================

    v_status := 'FAIL';
    v_details := 'Duplicate attendance was accepted.';

    BEGIN
        CALL record_attendance(
            v_enrollment_1001,
            DATE '2026-11-02',
            'Present',
            v_teacher_id,
            'Duplicate attendance test'
        );

        RAISE EXCEPTION USING
            ERRCODE = 'ZX001',
            MESSAGE = 'Rollback successful test operation';

    EXCEPTION
        WHEN unique_violation THEN
            v_status := 'PASS';
            v_details := 'Duplicate daily attendance rejected.';
        WHEN SQLSTATE 'ZX001' THEN
            NULL;
        WHEN OTHERS THEN
            v_details := SQLERRM;
    END;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'record_attendance: duplicate attendance',
            v_status, v_details);


    -- ========================================================
    -- 10. ATTENDANCE TRIGGER
    -- Nov 9 is a non-instructional day.
    -- ========================================================

    v_status := 'FAIL';
    v_details := 'Attendance on a non-instructional day was accepted.';

    BEGIN
        CALL record_attendance(
            v_enrollment_1006,
            DATE '2026-11-09',
            'Present',
            v_teacher_id,
            'Non-instructional day test'
        );

        RAISE EXCEPTION USING
            ERRCODE = 'ZX001',
            MESSAGE = 'Rollback successful test operation';

    EXCEPTION
        WHEN raise_exception THEN
            v_status := 'PASS';
            v_details := 'Attendance trigger rejected a non-instructional day.';
        WHEN SQLSTATE 'ZX001' THEN
            NULL;
        WHEN OTHERS THEN
            v_details := SQLERRM;
    END;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'Attendance trigger: non-instructional day',
            v_status, v_details);


    -- ========================================================
    -- 11. PROCEDURE: SAVE ACADEMIC RESULT SUCCESSFULLY
    -- ========================================================

    v_status := 'FAIL';
    v_details := 'Valid academic result could not be saved.';

    BEGIN
        CALL save_academic_result(
            v_enrollment_1001,
            v_assessment_english,
            87.50,
            'Database testing'
        );

        v_status := 'PASS';
        v_details := 'Valid academic result procedure executed successfully.';

        RAISE EXCEPTION USING
            ERRCODE = 'ZX001',
            MESSAGE = 'Rollback successful test operation';

    EXCEPTION
        WHEN SQLSTATE 'ZX001' THEN
            NULL;
        WHEN OTHERS THEN
            v_status := 'FAIL';
            v_details := SQLERRM;
    END;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'save_academic_result: valid result',
            v_status, v_details);


    -- ========================================================
    -- 12. ACADEMIC RESULT TRIGGER
    -- Obtained marks exceed assessment total marks.
    -- ========================================================

    v_status := 'FAIL';
    v_details := 'Marks exceeding total marks were accepted.';

    BEGIN
        CALL save_academic_result(
            v_enrollment_1001,
            v_assessment_english,
            150,
            'Invalid marks test'
        );

        RAISE EXCEPTION USING
            ERRCODE = 'ZX001',
            MESSAGE = 'Rollback successful test operation';

    EXCEPTION
        WHEN raise_exception THEN
            v_status := 'PASS';
            v_details := 'Academic result trigger rejected excessive marks.';
        WHEN SQLSTATE 'ZX001' THEN
            NULL;
        WHEN OTHERS THEN
            v_details := SQLERRM;
    END;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'Academic result trigger: excessive marks',
            v_status, v_details);


    -- ========================================================
    -- 13. ACADEMIC RESULT TRIGGER
    -- Enrollment and assessment belong to different sections.
    -- ========================================================

    v_status := 'FAIL';
    v_details := 'Mismatched enrollment and assessment were accepted.';

    BEGIN
        CALL save_academic_result(
            v_enrollment_1001,
            v_assessment_10a,
            80,
            'Section mismatch test'
        );

        RAISE EXCEPTION USING
            ERRCODE = 'ZX001',
            MESSAGE = 'Rollback successful test operation';

    EXCEPTION
        WHEN raise_exception THEN
            v_status := 'PASS';
            v_details := 'Academic result trigger rejected mismatched sections.';
        WHEN SQLSTATE 'ZX001' THEN
            NULL;
        WHEN OTHERS THEN
            v_details := SQLERRM;
    END;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'Academic result trigger: section mismatch',
            v_status, v_details);


    -- ========================================================
    -- 14. PROCEDURE: PROMOTE STUDENT
    -- STU-1001 moves from Grade 9A to Grade 10A.
    -- This test is rolled back.
    -- ========================================================

    v_status := 'FAIL';
    v_details := 'Student promotion procedure failed.';

    BEGIN
        CALL promote_student(
            v_student_1001,
            v_class_section_10a,
            DATE '2026-11-19'
        );

        v_status := 'PASS';
        v_details := 'Student promotion procedure executed successfully.';

        RAISE EXCEPTION USING
            ERRCODE = 'ZX001',
            MESSAGE = 'Rollback successful test operation';

    EXCEPTION
        WHEN SQLSTATE 'ZX001' THEN
            NULL;
        WHEN OTHERS THEN
            v_status := 'FAIL';
            v_details := SQLERRM;
    END;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'promote_student: valid promotion',
            v_status, v_details);


    -- ========================================================
    -- 15. VIEW: STUDENT ATTENDANCE
    -- ========================================================

    SELECT attendance_percentage
    INTO v_percentage
    FROM vw_student_attendance
    WHERE registration_no = 'STU-1004';

    v_status := 'PASS';
    v_details := 'Attendance view returned STU-1004 with percentage below threshold.';

    IF v_percentage IS NULL OR v_percentage >= 75 THEN
        v_status := 'FAIL';
        v_details := 'Expected STU-1004 attendance percentage below 75%.';
    END IF;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'vw_student_attendance',
            v_status, v_details);


    -- ========================================================
    -- 16. VIEW: LOW ATTENDANCE
    -- ========================================================

    SELECT EXISTS (
        SELECT 1
        FROM vw_low_attendance
        WHERE registration_no = 'STU-1004'
    )
    INTO v_exists;

    v_status := CASE WHEN v_exists THEN 'PASS' ELSE 'FAIL' END;

    v_details := CASE
        WHEN v_exists THEN 'STU-1004 correctly appears in low attendance.'
        ELSE 'STU-1004 was not found in low attendance.'
    END;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'vw_low_attendance',
            v_status, v_details);


    -- ========================================================
    -- 17. VIEW: MISSING ATTENDANCE
    -- ========================================================

    SELECT EXISTS (
        SELECT 1
        FROM vw_missing_attendance
        WHERE registration_no = 'STU-1006'
          AND school_date = DATE '2026-11-12'
    )
    INTO v_exists;

    v_status := CASE WHEN v_exists THEN 'PASS' ELSE 'FAIL' END;

    v_details := CASE
        WHEN v_exists THEN 'Missing attendance for STU-1006 correctly identified.'
        ELSE 'Expected missing attendance record was not found.'
    END;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'vw_missing_attendance',
            v_status, v_details);


    -- ========================================================
    -- 18. VIEW: STUDENT ACADEMIC HISTORY
    -- ========================================================

    SELECT COUNT(*)
    INTO v_count
    FROM vw_student_academic_history
    WHERE registration_no = 'STU-1001';

    v_status := CASE WHEN v_count >= 2 THEN 'PASS' ELSE 'FAIL' END;

    v_details := 'Academic history records found: ' || v_count;

    INSERT INTO db_test_results
    VALUES (DEFAULT, 'vw_student_academic_history',
            v_status, v_details);


END $$;


-- ============================================================
-- FINAL TEST REPORT
-- ============================================================

SELECT
    test_no,
    test_name,
    result,
    details
FROM db_test_results
ORDER BY test_no;


-- ============================================================
-- SUMMARY
-- ============================================================

SELECT
    COUNT(*) AS total_tests,
    COUNT(*) FILTER (WHERE result = 'PASS') AS passed,
    COUNT(*) FILTER (WHERE result = 'FAIL') AS failed
FROM db_test_results;
