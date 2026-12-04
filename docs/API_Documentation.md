# Student Academic Records and Attendance Management System

## Backend API Documentation

**Course:** CS 341 Database Systems --- Fall 2026\
**Database:** PostgreSQL (`Dbs_Project`)\
**Backend:** Node.js + Express\
**Frontend:** React\
**API base URL (development):** `http://localhost:5000/api`

> **Status:** Proposed API contract based on the supplied
> `01_schema.sql` and `02_seed_data.sql`. These endpoints are
> documentation/design; they are not implemented merely by appearing
> here. The frontend and backend should follow this contract unless the
> team agrees on a change.

------------------------------------------------------------------------

## 1. General conventions

### 1.1 Base URL

All endpoints below are relative to:

``` text
http://localhost:5000/api
```

### 1.2 Request and response format

-   Send and receive JSON unless an endpoint states otherwise.
-   Use `Content-Type: application/json` for requests with a body.
-   Use ISO date strings: `YYYY-MM-DD`.
-   Database-generated identity IDs are returned as numbers.
-   PostgreSQL `NUMERIC` values may be returned by the `pg` driver as
    strings. The frontend should format them for display rather than
    assuming they are always JavaScript numbers.
-   Use the exact enum-like values defined by the database, including
    capitalization.

### 1.3 Standard success response

Single record:

``` json
{
  "status": "success",
  "data": {
    "student_id": 1,
    "registration_no": "STU-1001"
  }
}
```

Collection:

``` json
{
  "status": "success",
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0
  }
}
```

For simple lists, pagination metadata may be omitted if pagination is
not implemented.

Successful operation without a returned record:

``` json
{
  "status": "success",
  "message": "Operation completed successfully"
}
```

### 1.4 Standard error response

``` json
{
  "status": "error",
  "message": "A human-readable explanation"
}
```

For validation errors, the backend may include field-specific details:

``` json
{
  "status": "error",
  "message": "Validation failed",
  "errors": {
    "registration_no": "Registration number is required"
  }
}
```

### 1.5 HTTP status codes

  Code    Meaning
  ------- --------------------------------------------------------------
  `200`   Request successful
  `201`   Record created
  `400`   Invalid request or validation failure
  `404`   Requested record does not exist
  `409`   Duplicate record or database relationship prevents operation
  `500`   Unexpected server/database error

The backend should translate PostgreSQL constraint and trigger errors
into useful API messages. Do not return raw database stack traces to the
frontend.

### 1.6 Common query parameters

Collection endpoints may support:

  Parameter   Purpose
  ----------- ----------------------------
  `page`      Page number, starting at 1
  `limit`     Records per page
  `search`    Search term
  `sortBy`    Approved column to sort by
  `order`     `asc` or `desc`

Only allow known column names for sorting. Never insert a user-supplied
sort column directly into SQL.

------------------------------------------------------------------------

## 2. API overview

  ----------------------------------------------------------------------------------------------------
  Module            Method            Endpoint                                      Purpose
  ----------------- ----------------- --------------------------------------------- ------------------
  Health            `GET`             `/health`                                     Check
                                                                                    backend/database
                                                                                    connection

  Students          `GET`             `/students`                                   List/search
                                                                                    students

  Students          `GET`             `/students/:id`                               Get one student

  Students          `POST`            `/students`                                   Create student

  Students          `PUT`             `/students/:id`                               Update student

  Students          `DELETE`          `/students/:id`                               Delete student
                                                                                    when permitted

  Class sections    `GET`             `/class-sections`                             List class
                                                                                    sections

  Class sections    `GET`             `/class-sections/:id`                         Get one class
                                                                                    section

  Class sections    `POST`            `/class-sections`                             Create class
                                                                                    section

  Class sections    `PUT`             `/class-sections/:id`                         Update class
                                                                                    section

  Class sections    `DELETE`          `/class-sections/:id`                         Delete when not
                                                                                    referenced

  Teachers          `GET`             `/teachers`                                   List teachers

  Teachers          `GET`             `/teachers/:id`                               Get one teacher

  Teachers          `POST`            `/teachers`                                   Create teacher

  Teachers          `PUT`             `/teachers/:id`                               Update teacher

  Teachers          `DELETE`          `/teachers/:id`                               Delete when not
                                                                                    referenced

  Subjects          `GET`             `/subjects`                                   List subjects

  Subjects          `GET`             `/subjects/:id`                               Get one subject

  Subjects          `POST`            `/subjects`                                   Create subject

  Subjects          `PUT`             `/subjects/:id`                               Update subject

  Subjects          `DELETE`          `/subjects/:id`                               Delete when not
                                                                                    referenced

  Enrollments       `GET`             `/enrollments`                                List/filter
                                                                                    enrollment history

  Enrollments       `GET`             `/enrollments/:id`                            Get enrollment
                                                                                    details

  Enrollments       `POST`            `/enrollments`                                Enroll a student

  Enrollments       `PUT`             `/enrollments/:id`                            Update permitted
                                                                                    enrollment fields

  Enrollments       `PATCH`           `/enrollments/:id/parent-contact`             Update parent
                                                                                    follow-up status

  Enrollments       `POST`            `/enrollments/promote`                        Promote a student

  Assessments       `GET`             `/assessments`                                List/filter
                                                                                    assessments

  Assessments       `GET`             `/assessments/:id`                            Get one assessment

  Assessments       `POST`            `/assessments`                                Create assessment

  Assessments       `PUT`             `/assessments/:id`                            Update assessment

  Assessments       `DELETE`          `/assessments/:id`                            Delete when not
                                                                                    referenced

  Results           `GET`             `/results`                                    List results

  Results           `GET`             `/results/:id`                                Get one result

  Results           `POST`            `/results`                                    Insert or update a
                                                                                    result

  Results           `GET`             `/results/student/:registrationNo`            Student academic
                                                                                    history

  Attendance        `GET`             `/attendance`                                 List/filter
                                                                                    attendance records

  Attendance        `GET`             `/attendance/:id`                             Get one attendance
                                                                                    record

  Attendance        `POST`            `/attendance`                                 Record attendance

  Attendance        `PUT`             `/attendance/:id`                             Correct an
                                                                                    attendance record

  Reports           `GET`             `/reports/attendance`                         Attendance summary

  Reports           `GET`             `/reports/low-attendance`                     Students below
                                                                                    threshold

  Reports           `GET`             `/reports/missing-attendance`                 Missing attendance
                                                                                    entries

  Reports           `GET`             `/reports/academic-history/:registrationNo`   Academic history
  ----------------------------------------------------------------------------------------------------

------------------------------------------------------------------------

## 3. Health

### `GET /health`

Checks that the Express backend can query PostgreSQL.

**Success --- `200`:**

``` json
{
  "status": "success",
  "message": "Backend and PostgreSQL are connected",
  "database": "Dbs_Project",
  "serverTime": "2026-12-04T14:39:33.110Z"
}
```

This is the health-check endpoint already tested in the development
environment.

------------------------------------------------------------------------

## 4. Students

Database table: `student`

Fields:

  ----------------------------------------------------------------------------
  Field                Type                Required on create Notes
  -------------------- ---------------- --------------------- ----------------
  `student_id`         BIGINT identity                     No Generated by
                                                              database

  `registration_no`    VARCHAR(30)                        Yes Unique

  `first_name`         VARCHAR(100)                       Yes 

  `last_name`          VARCHAR(100)                       Yes 

  `date_of_birth`      DATE                                No 

  `gender`             VARCHAR(20)                         No `Male`,
                                                              `Female`,
                                                              `Other`, or null

  `admission_date`     DATE                                No Defaults to
                                                              current date

  `guardian_name`      VARCHAR(150)                       Yes 

  `guardian_contact`   VARCHAR(30)                        Yes Keep as string
                                                              to preserve
                                                              leading zeroes
  ----------------------------------------------------------------------------

### `GET /students`

Returns students. Suggested filters: `search`, `registrationNo`, `page`,
`limit`.

**Example response --- `200`:**

``` json
{
  "status": "success",
  "data": [
    {
      "student_id": 1,
      "registration_no": "STU-1001",
      "first_name": "Ali",
      "last_name": "Khan",
      "date_of_birth": "2012-03-15",
      "gender": "Male",
      "admission_date": "2024-08-01",
      "guardian_name": "Ahmed Khan",
      "guardian_contact": "03001234567"
    }
  ]
}
```

### `GET /students/:id`

Returns one student by `student_id`.

-   `200`: student returned.
-   `404`: student not found.

### `POST /students`

Creates a student. Do not send `student_id`.

**Request body:**

``` json
{
  "registration_no": "STU-1007",
  "first_name": "Hassan",
  "last_name": "Raza",
  "date_of_birth": "2012-05-12",
  "gender": "Male",
  "admission_date": "2026-12-01",
  "guardian_name": "Imran Raza",
  "guardian_contact": "03061234567"
}
```

`date_of_birth`, `gender` and `admission_date` are optional; the
database supplies the default admission date when omitted.

-   `201`: created; return the inserted student.
-   `400`: missing required field or invalid gender/date.
-   `409`: registration number already exists.

### `PUT /students/:id`

Updates the editable student fields. The request body should contain the
complete set of editable fields.

``` json
{
  "registration_no": "STU-1007",
  "first_name": "Hassan",
  "last_name": "Raza",
  "date_of_birth": "2012-05-12",
  "gender": "Male",
  "admission_date": "2026-12-01",
  "guardian_name": "Imran Raza",
  "guardian_contact": "03061234567"
}
```

-   `200`: updated student returned.
-   `404`: student not found.
-   `400`: invalid values.
-   `409`: duplicate registration number.

### `DELETE /students/:id`

Deletes a student only if database relationships allow it. The
`enrollment` table uses `ON DELETE RESTRICT`, so a student with
enrollment history cannot be deleted.

-   `200`: deleted.
-   `404`: student not found.
-   `409`: student has enrollment/history and cannot be deleted.

**Frontend note:** Do not assume every student can be deleted. Show a
useful message if the record is protected by academic history.

------------------------------------------------------------------------

## 5. Class sections

Database table: `class_section`

Fields:

  --------------------------------------------------------------------------------
  Field                    Type                Required on create Notes
  ------------------------ ---------------- --------------------- ----------------
  `class_section_id`       BIGINT identity                     No Generated

  `grade`                  VARCHAR(50)                        Yes 

  `section_name`           VARCHAR(20)                        Yes 

  `academic_year`          VARCHAR(20)                        Yes Example:
                                                                  `2026-27`

  `capacity`               INTEGER                            Yes Must be greater
                                                                  than 0

  `attendance_threshold`   NUMERIC(5,2)                        No Defaults to
                                                                  `85.00`; range
                                                                  0--100
  --------------------------------------------------------------------------------

### `GET /class-sections`

Returns class sections. Suggested filters: `academicYear`, `grade`.

### `GET /class-sections/:id`

Returns one class section.

### `POST /class-sections`

**Request body:**

``` json
{
  "grade": "9",
  "section_name": "C",
  "academic_year": "2026-27",
  "capacity": 30,
  "attendance_threshold": 80
}
```

-   `201`: created.
-   `400`: invalid capacity or threshold.
-   `409`: same grade, section and academic year already exists.

### `PUT /class-sections/:id`

Updates `grade`, `section_name`, `academic_year`, `capacity` and
`attendance_threshold`.

-   `200`: updated.
-   `404`: not found.
-   `400`: invalid values.
-   `409`: unique combination already exists.

### `DELETE /class-sections/:id`

A class section referenced by enrollments or assessments cannot be
deleted because of foreign-key restrictions.

-   `200`: deleted.
-   `404`: not found.
-   `409`: section is referenced by other records.

------------------------------------------------------------------------

## 6. Teachers

Database table: `teacher`

Fields: `teacher_id` (generated), `first_name`, `last_name`, `email`
(unique), `contact_number` (optional).

### `GET /teachers`

Returns all teachers. Suggested filter: `search`.

### `GET /teachers/:id`

Returns one teacher.

### `POST /teachers`

**Request body:**

``` json
{
  "first_name": "Amina",
  "last_name": "Khan",
  "email": "amina.khan@school.edu",
  "contact_number": "03131234567"
}
```

-   `201`: created.
-   `400`: missing required fields or invalid email format.
-   `409`: email already exists.

### `PUT /teachers/:id`

Updates the teacher's name, email and contact number.

### `DELETE /teachers/:id`

Teachers referenced by assessments or attendance records cannot be
deleted (`ON DELETE RESTRICT`).

-   `200`: deleted.
-   `404`: not found.
-   `409`: teacher is referenced by assessments or attendance.

------------------------------------------------------------------------

## 7. Subjects

Database table: `subject`

Fields: `subject_id` (generated), `subject_code` (unique),
`subject_name`.

### `GET /subjects`

Returns all subjects. Suggested filter: `search`.

### `GET /subjects/:id`

Returns one subject.

### `POST /subjects`

**Request body:**

``` json
{
  "subject_code": "BIO101",
  "subject_name": "Biology"
}
```

-   `201`: created.
-   `400`: required field missing.
-   `409`: subject code already exists.

### `PUT /subjects/:id`

Updates `subject_code` and `subject_name`.

### `DELETE /subjects/:id`

A subject referenced by an assessment cannot be deleted
(`ON DELETE RESTRICT`).

-   `200`: deleted.
-   `404`: not found.
-   `409`: subject is referenced by assessments.

------------------------------------------------------------------------

## 8. Enrollments

Database table: `enrollment`

An enrollment links one student to one class section. Previous
enrollments are retained to preserve academic history.

Fields:

  ----------------------------------------------------------------------------------
  Field                     Type                Required on create Notes
  ------------------------- ---------------- --------------------- -----------------
  `enrollment_id`           BIGINT identity                     No Generated

  `student_id`              BIGINT                             Yes References
                                                                   student

  `class_section_id`        BIGINT                             Yes References class
                                                                   section

  `enrollment_date`         DATE                                No Defaults to
                                                                   current date

  `status`                  VARCHAR(20)                         No Defaults to
                                                                   `Active`;
                                                                   allowed:
                                                                   `Active`,
                                                                   `Completed`,
                                                                   `Withdrawn`

  `parent_contact_status`   VARCHAR(30)                         No Defaults to
                                                                   `Not Required`;
                                                                   allowed:
                                                                   `Not Required`,
                                                                   `Pending`,
                                                                   `Contacted`

  `parent_contact_date`     DATE                                No Must be null
                                                                   unless status is
                                                                   `Contacted`
  ----------------------------------------------------------------------------------

### `GET /enrollments`

Returns enrollment records. Suggested filters: `studentId`,
`registrationNo`, `classSectionId`, `academicYear`, `status`.

The response should include joined student and class-section display
fields where useful, while retaining the enrollment fields.

### `GET /enrollments/:id`

Returns one enrollment with its student and class-section details.

### `POST /enrollments`

Creates an enrollment.

**Request body:**

``` json
{
  "student_id": 7,
  "class_section_id": 2,
  "enrollment_date": "2026-12-04",
  "status": "Active",
  "parent_contact_status": "Not Required",
  "parent_contact_date": null
}
```

-   `201`: created.
-   `400`: invalid status or parent-contact combination.
-   `404`: student or class section not found.
-   `409`: student is already enrolled in that same class section.

The database's unique constraint is on `(student_id, class_section_id)`.
It does not itself prevent a student from having more than one active
enrollment in different sections. The backend should check for an
existing active enrollment before creating a new one.

### `PUT /enrollments/:id`

Updates permitted enrollment fields. Recommended editable fields:
`class_section_id`, `enrollment_date`, `status`,
`parent_contact_status`, `parent_contact_date`.

Do not change `student_id` through this endpoint. Use the promotion
workflow when moving a student to a new class section.

### `PATCH /enrollments/:id/parent-contact`

Updates the manual parent follow-up status.

**Request body --- mark as pending:**

``` json
{
  "parent_contact_status": "Pending",
  "parent_contact_date": null
}
```

**Request body --- mark as contacted:**

``` json
{
  "parent_contact_status": "Contacted",
  "parent_contact_date": "2026-12-04"
}
```

**Request body --- no follow-up required:**

``` json
{
  "parent_contact_status": "Not Required",
  "parent_contact_date": null
}
```

The database requires `parent_contact_date` to be null unless the status
is `Contacted`.

### `POST /enrollments/promote`

Calls the existing PostgreSQL procedure `promote_student`.

**Request body:**

``` json
{
  "student_id": 1,
  "new_class_section_id": 4,
  "enrollment_date": "2026-12-04"
}
```

`enrollment_date` is optional; the procedure defaults it to the current
date.

**Expected behaviour:**

1.  The student must have an active enrollment.
2.  The existing active enrollment is changed to `Completed`.
3.  A new active enrollment is inserted in the target class section.
4.  The previous enrollment remains in the database.

**Success --- `200`:**

``` json
{
  "status": "success",
  "message": "Student promoted successfully"
}
```

-   `400`: student has no active enrollment or procedure validation
    fails.
-   `404`: student or target class section does not exist.
-   `409`: duplicate enrollment or another database constraint prevents
    promotion.

**Implementation note:** Run the procedure with parameterized SQL.
Consider wrapping the operation and any additional backend checks in a
transaction. The procedure itself performs the update and insert as one
database call.

------------------------------------------------------------------------

## 9. Assessments

Database table: `assessment`

Fields:

  Field                Type                Required Notes
  -------------------- ----------------- ---------- --------------------------
  `assessment_id`      BIGINT identity           No Generated
  `class_section_id`   BIGINT                   Yes References class section
  `subject_id`         BIGINT                   Yes References subject
  `teacher_id`         BIGINT                   Yes References teacher
  `assessment_name`    VARCHAR(150)             Yes 
  `assessment_type`    VARCHAR(50)              Yes Example: Midterm
  `assessment_date`    DATE                     Yes 
  `total_marks`        NUMERIC(8,2)             Yes Must be greater than 0

### `GET /assessments`

Returns assessments. Suggested filters: `classSectionId`, `subjectId`,
`teacherId`, `academicYear`, `assessmentType`.

Include joined grade, section, subject name and teacher name for
frontend display.

### `GET /assessments/:id`

Returns one assessment with its related class, subject and teacher
information.

### `POST /assessments`

**Request body:**

``` json
{
  "class_section_id": 2,
  "subject_id": 1,
  "teacher_id": 1,
  "assessment_name": "English Final Exam",
  "assessment_type": "Final",
  "assessment_date": "2026-12-15",
  "total_marks": 100
}
```

-   `201`: created.
-   `400`: missing fields or `total_marks` is not greater than zero.
-   `404`: referenced class section, subject or teacher not found.

### `PUT /assessments/:id`

Updates the assessment's class section, subject, teacher, name, type,
date and total marks.

If existing results would become invalid after changing the assessment's
class section or total marks, the database's result validation trigger
protects inserts/updates to results, but the backend should check the
impact before allowing such changes.

### `DELETE /assessments/:id`

An assessment referenced by academic results cannot be deleted because
of `ON DELETE RESTRICT`.

-   `200`: deleted.
-   `404`: not found.
-   `409`: assessment has results.

------------------------------------------------------------------------

## 10. Academic results

Database table: `academic_result`\
Stored procedure: `save_academic_result`\
Academic history view: `vw_student_academic_history`

Fields:

-   `result_id`: generated identity.
-   `enrollment_id`: required.
-   `assessment_id`: required.
-   `obtained_marks`: required; must be at least 0 and cannot exceed the
    assessment's total marks.
-   `remarks`: optional.

The database validates that the enrollment and assessment belong to the
same class section.

### `GET /results`

Returns results. Suggested filters: `enrollmentId`, `assessmentId`,
`registrationNo`, `classSectionId`, `subjectId`.

Include student, assessment, subject and total-mark display fields where
useful.

### `GET /results/:id`

Returns one result with related student and assessment details.

### `POST /results`

Calls `save_academic_result`. This procedure inserts a result or updates
the existing result for the same `(enrollment_id, assessment_id)` pair.

**Request body:**

``` json
{
  "enrollment_id": 2,
  "assessment_id": 1,
  "obtained_marks": 86,
  "remarks": "Good performance"
}
```

**Success --- `200`:**

``` json
{
  "status": "success",
  "message": "Academic result saved successfully"
}
```

Use `201` if the backend distinguishes a newly inserted result from an
updated one; otherwise use `200` consistently for this upsert operation.

-   `400`: negative marks, marks above total marks, or
    enrollment/assessment section mismatch.
-   `404`: enrollment or assessment not found.
-   `409`: another database constraint prevents saving.

### `GET /results/student/:registrationNo`

Returns the student's academic history from
`vw_student_academic_history`.

Example:

``` text
GET /api/results/student/STU-1001
```

The view returns registration number, student name, grade, section,
academic year, subject name/code, assessment name/type/date, total marks
and obtained marks.

-   `200`: history returned. An empty array means no result records were
    found.
-   `404`: optional behaviour if the registration number does not belong
    to a student. The backend can check the student first.

------------------------------------------------------------------------

## 11. Attendance

Database table: `attendance`\
Stored procedure: `record_attendance`\
Views: `vw_student_attendance`, `vw_low_attendance`,
`vw_missing_attendance`

Allowed statuses:

-   `Present`
-   `Absent`
-   `Late`

Both `Present` and `Late` count as attended days in the attendance view.

### `GET /attendance`

Returns attendance records. Suggested filters: `date`, `startDate`,
`endDate`, `enrollmentId`, `registrationNo`, `classSectionId`, `status`.

Include student registration number/name, grade, section and teacher
name for display.

### `GET /attendance/:id`

Returns one attendance record with related student and teacher details.

### `POST /attendance`

Calls `record_attendance`.

**Request body:**

``` json
{
  "enrollment_id": 2,
  "attendance_date": "2026-12-04",
  "status": "Present",
  "teacher_id": 1,
  "remarks": null
}
```

The procedure's parameter names are `p_enrollment_id`,
`p_attendance_date`, `p_status`, `p_teacher_id` and optional
`p_remarks`.

**Database rules:**

1.  The enrollment must exist.
2.  The teacher must exist.
3.  The status must be `Present`, `Absent` or `Late`.
4.  The date must be an instructional day in the enrollment's academic
    year, as recorded in `school_day`.
5.  Only one attendance row is allowed per enrollment per date.

-   `201`: attendance recorded.
-   `400`: invalid status or date is not an instructional school day.
-   `404`: enrollment or teacher not found.
-   `409`: attendance already exists for that enrollment/date.

### `PUT /attendance/:id`

Updates an existing attendance record. Suggested editable fields:
`attendance_date`, `status`, `marked_by_teacher_id`, `remarks`.

The update must continue to satisfy the instructional-day trigger,
status check, foreign keys and unique enrollment/date constraint. Use a
parameterized `UPDATE` query.

-   `200`: updated.
-   `404`: attendance record not found.
-   `400`: invalid status or non-instructional date.
-   `409`: another attendance record already exists for that
    enrollment/date.

------------------------------------------------------------------------

## 12. Reports

Use the existing database views for these endpoints.

### `GET /reports/attendance`

Source: `vw_student_attendance`

Returns attendance information per enrollment, including:

-   `enrollment_id`
-   `student_id`
-   `registration_no`
-   `first_name`
-   `last_name`
-   `grade`
-   `section_name`
-   `academic_year`
-   `recorded_days`
-   `attended_days`
-   `absent_days`
-   `total_instructional_days`
-   `attendance_percentage`
-   `attendance_threshold`

Suggested filters: `registrationNo`, `classSectionId`, `academicYear`.

### `GET /reports/low-attendance`

Source: `vw_low_attendance`

Returns students below their class section's configured attendance
threshold, subject to the view's condition that all instructional days
counted so far have a recorded attendance entry.

### `GET /reports/missing-attendance`

Source: `vw_missing_attendance`

Returns active enrollments with no attendance record for an
instructional day up to the current date.

Returned fields:

-   `enrollment_id`
-   `registration_no`
-   `first_name`
-   `last_name`
-   `grade`
-   `section_name`
-   `school_date`

### `GET /reports/academic-history/:registrationNo`

Source: `vw_student_academic_history`

Returns the same academic history data described in the Results section.
This route is an alternative report-oriented URL for the frontend; it
can share the same controller/query as
`/results/student/:registrationNo`.

------------------------------------------------------------------------

## 13. Database procedures and views mapping

  API operation                    Database object
  -------------------------------- ----------------------------------
  Record attendance                `CALL record_attendance(...)`
  Save or update academic result   `CALL save_academic_result(...)`
  Promote student                  `CALL promote_student(...)`
  Attendance summary               `vw_student_attendance`
  Low attendance list              `vw_low_attendance`
  Academic history                 `vw_student_academic_history`
  Missing attendance               `vw_missing_attendance`

### Procedure call examples

Use parameterized queries through `pg`. Do not concatenate request
values into SQL.

``` sql
CALL record_attendance($1, $2, $3, $4, $5);
```

``` sql
CALL save_academic_result($1, $2, $3, $4);
```

``` sql
CALL promote_student($1, $2, $3);
```

------------------------------------------------------------------------

## 14. Important implementation rules

1.  **Use parameterized SQL** (`$1`, `$2`, etc.) for all request values.
2.  **Do not expose database credentials** to the React application.
3.  **Do not commit `.env`** to GitHub. Keep a safe `.env.example`.
4.  **Use transactions** for multi-query operations that must succeed or
    fail together.
5.  **Respect foreign-key restrictions.** Several records are historical
    and should not be physically deleted when referenced.
6.  **Preserve exact status values and capitalization** used by the
    database.
7.  **Treat phone numbers as strings**, not integers.
8.  **Validate IDs and required fields** before querying.
9.  **Handle empty result sets** as successful responses with
    `data: []`.
10. **Do not return raw SQL errors, credentials or stack traces** to the
    frontend.
11. **Do not invent fields** such as `created_at`, `updated_at`, student
    email, teacher login credentials or user roles; they are not present
    in the supplied schema.
12. The schema does not define authentication or user accounts.
    Authentication is therefore not included in this API contract.

------------------------------------------------------------------------

## 15. Important database behaviour and caveats

These points follow from the supplied SQL schema and should be
considered during implementation:

-   `student`, `teacher`, `subject`, `class_section`, `assessment`,
    `enrollment`, `academic_result` and `attendance` use database
    constraints to protect relationships and data integrity.
-   Enrollment uniqueness is enforced for
    `(student_id, class_section_id)`. The schema does not enforce only
    one active enrollment per student across all sections. The backend
    should check this when creating an enrollment.
-   `promote_student` completes every active enrollment for the student
    before inserting the new active enrollment. The backend should
    verify that the requested target section is appropriate before
    calling it.
-   `save_academic_result` is an upsert based on
    `(enrollment_id, assessment_id)`.
-   `record_attendance` inserts a new row. It does not update an
    existing attendance record; use the attendance update endpoint for
    corrections.
-   Attendance creation depends on a matching instructional date in
    `school_day`. If the calendar has no matching row, the trigger
    rejects attendance.
-   `vw_low_attendance` only includes enrollments where
    `recorded_days = total_instructional_days`. Students with missing
    attendance entries may therefore appear in the missing-attendance
    report rather than the low-attendance report.
-   `vw_student_attendance` calculates its denominator using
    instructional days in the class section's academic year up to the
    current date. It does not currently limit the denominator to dates
    on or after an individual student's enrollment date. Confirm whether
    that is the intended business rule before changing the view.
-   The schema's `DROP ... CASCADE` statements are for development/reset
    use only. Do not rerun the full schema script against a database
    containing data you need to preserve.

------------------------------------------------------------------------

## 16. Suggested implementation order

Build and integrate one module at a time:

1.  Health check and database connection.
2.  Students.
3.  Class sections.
4.  Teachers and subjects.
5.  Enrollments and promotion.
6.  Assessments.
7.  Academic results.
8.  Attendance.
9.  Reports.

For each module:

1.  Implement the backend route and controller.
2.  Test requests and responses with Postman or Thunder Client.
3.  Share the confirmed request/response examples with the frontend
    developer.
4.  Connect the React page using Axios.
5.  Test the complete workflow against PostgreSQL before moving to the
    next module.

------------------------------------------------------------------------

## 17. Frontend integration example

Example Axios service for listing students:

``` js
import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json"
  }
});

export const getStudents = async () => {
  const response = await API.get("/students");
  return response.data.data;
};

export const createStudent = async (studentData) => {
  const response = await API.post("/students", studentData);
  return response.data.data;
};

export default API;
```

For development, the frontend can use mock data until the corresponding
backend endpoint is ready. Replace the mock data with API calls module
by module.

------------------------------------------------------------------------

**End of API documentation**
