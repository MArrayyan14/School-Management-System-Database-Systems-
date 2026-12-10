-- ============================================================
-- CS 341 DATABASE SYSTEMS - FALL 2026
-- File: 04_app_enhancements.sql
-- Purpose: Business rules the application relies on that were
--          not yet enforced by 01_schema.sql.
-- Run AFTER 01_schema.sql (and 02_seed_data.sql). Safe to re-run.
-- ============================================================

-- ------------------------------------------------------------
-- 1. TRIGGER: section capacity
-- class_section.capacity existed but nothing enforced it.
-- An Active enrollment is rejected when the section is full.
-- The section row is locked (FOR UPDATE) so two simultaneous
-- enrolments cannot both take the last seat.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION validate_enrollment_capacity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_capacity INTEGER;
    v_active   INTEGER;
BEGIN
    IF NEW.status <> 'Active' THEN
        RETURN NEW;
    END IF;

    SELECT capacity
    INTO v_capacity
    FROM class_section
    WHERE class_section_id = NEW.class_section_id
    FOR UPDATE;

    -- Unknown section: let the foreign key report it (cleaner error).
    IF v_capacity IS NULL THEN
        RETURN NEW;
    END IF;

    SELECT COUNT(*)
    INTO v_active
    FROM enrollment
    WHERE class_section_id = NEW.class_section_id
      AND status = 'Active'
      AND enrollment_id IS DISTINCT FROM NEW.enrollment_id;

    IF v_active >= v_capacity THEN
        RAISE EXCEPTION
            'Class section is full (capacity %)', v_capacity;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_enrollment_capacity ON enrollment;

CREATE TRIGGER trg_validate_enrollment_capacity
BEFORE INSERT OR UPDATE OF status, class_section_id
ON enrollment
FOR EACH ROW
EXECUTE FUNCTION validate_enrollment_capacity();

-- ------------------------------------------------------------
-- 2. A student may have only ONE Active enrollment at a time.
-- promote_student() already completes the old enrollment first,
-- so promotions keep working.
-- ------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS uq_one_active_enrollment
    ON enrollment (student_id)
    WHERE status = 'Active';
