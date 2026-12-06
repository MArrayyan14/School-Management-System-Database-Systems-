-- ============================================================
-- CS 341 DATABASE SYSTEMS - FALL 2026
-- File: 05_auth.sql
-- Purpose: Login accounts and roles (Administrator, Teacher,
--          Department Head) plus the DEPARTMENT_HEAD table.
-- Run AFTER 01_schema.sql, 02_seed_data.sql, 04_app_enhancements.sql.
-- Safe to re-run.
-- ============================================================

-- ------------------------------------------------------------
-- 1. DEPARTMENT_HEAD: a staff member who oversees a department.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS department_head (
    department_head_id SERIAL PRIMARY KEY,
    first_name         VARCHAR(50)  NOT NULL,
    last_name          VARCHAR(50)  NOT NULL,
    email              VARCHAR(100) NOT NULL UNIQUE,
    contact_number     VARCHAR(20),
    department         VARCHAR(100) NOT NULL
);

-- ------------------------------------------------------------
-- 2. APP_USER: one login account per administrator, teacher or
--    department head. Only a bcrypt hash is stored, never the
--    password itself.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS app_user (
    user_id            SERIAL PRIMARY KEY,
    login_id           VARCHAR(30) NOT NULL,
    password_hash      TEXT        NOT NULL,
    role               VARCHAR(20) NOT NULL
                       CHECK (role IN ('Administrator', 'Teacher', 'Department Head')),
    teacher_id         INTEGER UNIQUE
                       REFERENCES teacher (teacher_id) ON DELETE CASCADE,
    department_head_id INTEGER UNIQUE
                       REFERENCES department_head (department_head_id) ON DELETE CASCADE,
    is_active          BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at         TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- The role decides which record the account is linked to.
    CONSTRAINT chk_app_user_role_link CHECK (
        (role = 'Administrator'   AND teacher_id IS NULL     AND department_head_id IS NULL) OR
        (role = 'Teacher'         AND teacher_id IS NOT NULL AND department_head_id IS NULL) OR
        (role = 'Department Head' AND department_head_id IS NOT NULL AND teacher_id IS NULL)
    )
);

-- Login IDs are not case sensitive ("Admin" = "admin").
CREATE UNIQUE INDEX IF NOT EXISTS uq_app_user_login_id
    ON app_user (LOWER(login_id));

-- ------------------------------------------------------------
-- 3. The administrator account:  ID: admin   Password: 1234
-- (the value below is the bcrypt hash of 1234).
-- ------------------------------------------------------------
INSERT INTO app_user (login_id, password_hash, role)
VALUES ('admin', '$2b$10$wKFRfXv7CmENnW6G1TjvneVvrHi7pmWcQCnPFL16LWPntdbPmuhd6', 'Administrator')
ON CONFLICT DO NOTHING;
