# School Management System — API Document

REST/JSON API for the React frontend. Built with **Node.js + Express 5 + node-postgres (`pg`)** on top of the PostgreSQL schema in `/database`.

> Every endpoint below has been exercised against a real PostgreSQL database by `npm run smoke` (99 checks, all passing).

---

## 1. Getting it running

```bash
# 1. Database (once). Create an empty DB, then run the scripts IN THIS ORDER:
createdb Dbs_Project
psql -d school_management -f database/01_schema.sql
psql -d school_management -f database/02_seed_data.sql        # sample data (optional but useful)
psql -d school_management -f database/04_app_enhancements.sql # capacity trigger + 1-active-enrollment rule

# 2. Backend
cd backend
npm install
cp .env.example .env        # then put YOUR postgres password in .env
npm run dev                 # http://localhost:5000
```

Check it works: open `http://localhost:5000/api/health` → `{"status":"success", ...}`.

**Frontend base URL:** `http://localhost:5000/api`
CORS already allows `http://localhost:5173` (Vite). To allow other origins set `CORS_ORIGIN=http://a,http://b` in `.env`.

```js
// frontend/src/api/client.js
import axios from 'axios'
export const api = axios.create({ baseURL: 'http://localhost:5000/api' })

// unwrap { success, data, meta } and surface the server's error message
api.interceptors.response.use(
  (res) => res.data,                                   // -> { success, data, meta? }
  (err) => Promise.reject(err.response?.data?.error ?? { message: err.message })
)

// usage
const { data, meta } = await api.get('/students', { params: { q: 'ali', page: 1 } })
await api.post('/attendance/bulk', payload)
```

---

## 2. Conventions

### Response envelope
```json
{ "success": true,  "data": <object | array>, "meta": { ... } }     // meta only on lists
{ "success": false, "error": { "code": "...", "message": "...", "details": ... } }
```

### Data types (already converted for you)
| Thing | JSON type | Example |
|---|---|---|
| ids and counts | number | `"student_id": 4` |
| marks, percentages | number | `"attendance_percentage": 33.33` |
| dates | string `YYYY-MM-DD` (no timezone) | `"school_date": "2026-11-02"` |
| `marked_at` | ISO timestamp string | `"2026-11-02T04:15:00.000Z"` |
| optional/empty values | `null` | `"remarks": null` |

Send dates as `YYYY-MM-DD`. Optional body fields may be omitted or `null`.

### Pagination (students, enrollments, results, attendance, missing-attendance)
Query: `?page=1&limit=20` (default 20, max 100). Response `meta`:
```json
{ "page": 1, "limit": 20, "total": 6, "totalPages": 1 }
```
Non-paginated lists return `meta: { "total": <row count> }`.

### Errors
| HTTP | `error.code` | When | What the UI should do |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | missing/invalid field | `error.details` = `[{ field, message }]` → show next to inputs |
| 400 | `INVALID_REFERENCE` | an id points to a record that doesn't exist | show message |
| 400 | `CHECK_VIOLATION` | value breaks a DB rule | show `message` |
| 400 | `INVALID_JSON` | body isn't valid JSON | (developer bug) |
| 404 | `NOT_FOUND` / `ROUTE_NOT_FOUND` | no such record / route | |
| 409 | `DUPLICATE` | unique rule (e.g. registration no. already used, attendance already recorded) | show `message` |
| 409 | `IN_USE` | can't delete — other records depend on it | show `message` |
| 422 | `BUSINESS_RULE_VIOLATION` | **raised by a database trigger / stored procedure** (see §4) | show `message` as-is, it is user-readable |
| 422 | `INVALID_ENROLLMENTS` | bulk attendance contained students not in that class | `details.invalid_enrollment_ids` |
| 503 | `DB_UNAVAILABLE` | database down | |
| 500 | `INTERNAL_ERROR` | bug | |

Bulk endpoints add `error.details.index` and `error.details.enrollment_id` so you can highlight the failing row.

Example:
```json
{ "success": false, "error": { "code": "BUSINESS_RULE_VIOLATION",
  "message": "Attendance can only be recorded on an instructional school day" } }
```

### Enumerations
| Field | Allowed values |
|---|---|
| `gender` | `Male`, `Female`, `Other` (or null) |
| enrollment `status` | `Active`, `Completed`, `Withdrawn` |
| `parent_contact_status` | `Not Required`, `Pending`, `Contacted` |
| attendance `status` | `Present`, `Absent`, `Late` (Present + Late count as attended) |
| `assessment_type` | free text — suggested: `Quiz`, `Assignment`, `Midterm`, `Final`, `Project` |
| `academic_year` | text like `2026-27` |

> There is **no authentication** in the schema. All endpoints are open. The sidebar's "Administrator" is just a label.

---

## 3. Pages → endpoints (what to call from which screen)

| Sidebar page | Calls |
|---|---|
| **Dashboard** | `GET /dashboard` — one call returns every stat card, the low-attendance list and recent students |
| **Students** | `GET /students` (search/filter/page) · `POST /students` · `PUT/DELETE /students/:id` · `GET /students/:id` + `/enrollments` `/attendance` `/results` for a detail drawer · dropdown: `GET /class-sections` |
| **Enrollments** | `GET /enrollments` · `POST /enrollments` · `POST /enrollments/promote` · `PATCH /enrollments/:id/status` · `PATCH /enrollments/:id/parent-contact` |
| **Attendance** | pick section → `GET /class-sections`, teacher → `GET /teachers`, date → `GET /attendance/roster` → save with `POST /attendance/bulk`. History: `GET /attendance` |
| **Subjects** | `GET/POST /subjects` · `PUT/DELETE /subjects/:id` |
| **Assessments** | `GET/POST /assessments` · `PUT/DELETE /assessments/:id`; dropdowns: `/class-sections`, `/subjects`, `/teachers` |
| **Academic Results** | pick assessment → `GET /assessments/:id/results` (mark sheet) → `POST /results/bulk`. Browse: `GET /results` |
| **Reports** | `GET /reports/*` (attendance summary, section attendance, low attendance, missing attendance, academic history, assessment performance) |
| **Settings** (suggested) | school calendar: `GET/POST /school-days`, `POST /school-days/generate`, `PUT/DELETE /school-days/:id` |
| *(no page yet — add as tabs/modals)* | **Class sections** `/class-sections`, **Teachers** `/teachers` |

---

## 4. Rules enforced by the database (so the UI can pre-empt them)

These come from **triggers and stored procedures**; the API returns them as HTTP **422** with a readable message.

| Rule | Where it fires | Message the API returns |
|---|---|---|
| Attendance only on an **instructional** school day (date must exist in the calendar with `is_instructional = true`) | trigger `trg_validate_attendance_day` | *Attendance can only be recorded on an instructional school day* |
| Marks can't exceed the assessment's total | trigger `trg_validate_academic_result` | *Obtained marks cannot exceed total marks (100)* |
| A result's student must be in the assessment's class | trigger `trg_validate_academic_result` | *Enrollment and assessment must belong to the same class section* |
| A section can't be over capacity | trigger `trg_validate_enrollment_capacity` | *Class section is full (capacity 30)* |
| Promote only students that have an active enrollment | procedure `promote_student` | *Student does not have an active enrollment* |
| One attendance record per student per day | unique constraint → **409** | *Attendance is already recorded for this student on this date* |
| One **Active** enrollment per student | unique index → **409** | *The student already has an active enrollment* |
| Can't delete rows others depend on | foreign keys → **409** `IN_USE` | *This record is referenced by other records…* |

**Tip:** `GET /attendance/roster` returns `can_mark` — disable the "Save" button when it is `false`.

---

## 5. Endpoint reference

`:id` is always the numeric primary key. All paths are prefixed with `/api`.

### 5.1 Dashboard

#### `GET /dashboard`
Optional `?academic_year=2026-27` (default: the year of the school day closest to today).
```json
{ "success": true, "data": {
  "academic_year": "2026-27",
  "stats": { "total_students": 6, "active_enrollments": 6, "class_sections": 3,
             "teachers": 3, "subjects": 4, "assessments": 4,
             "pending_parent_contacts": 1, "attendance_rate": 85.19 },
  "low_attendance": { "count": 1, "students": [
    { "enrollment_id": 2, "student_id": 4, "registration_no": "STU-1004",
      "first_name": "Ayesha", "last_name": "Sheikh", "grade": "9", "section_name": "A",
      "attendance_percentage": 33.33, "attendance_threshold": 75 } ] },
  "missing_attendance": { "missing_entries": 1, "students_affected": 1 },
  "recent_students": [ { "student_id": 6, "registration_no": "STU-1006", "first_name": "Mariam",
      "last_name": "Ali", "grade": "10", "section_name": "A", "enrollment_status": "Active" } ]
}}
```
`attendance_rate` is `null` when there are no instructional days yet.

#### `GET /academic-years`
`{ "current": "2026-27", "years": ["2026-27", "2025-26"] }` — for year dropdowns.

---

### 5.2 Students

**Student object** (list + `GET /students/:id`):
```json
{ "student_id": 1, "registration_no": "STU-1001", "first_name": "Ali", "last_name": "Khan",
  "date_of_birth": "2012-03-15", "gender": "Male", "admission_date": "2024-08-01",
  "guardian_name": "Ahmed Khan", "guardian_contact": "03001234567",
  "current_enrollment_id": 5, "current_class_section_id": 2,
  "grade": "9", "section_name": "A", "academic_year": "2026-27", "enrollment_status": "Active" }
```
The `current_*`, `grade`, `section_name`, `academic_year`, `enrollment_status` fields are `null` for a student who was never enrolled. `POST` / `PUT` return only the plain student columns (without those class fields).

| Method | Path | Notes |
|---|---|---|
| GET | `/students` | Query: `q` (name or registration no.), `class_section_id`, `enrollment_status`, `sort` = `name` (default) \| `registration` \| `recent`, `page`, `limit`. Paginated. |
| GET | `/students/:id` | 404 if missing |
| POST | `/students` | → 201 |
| PUT | `/students/:id` | full update (send all fields) |
| DELETE | `/students/:id` | → 409 `IN_USE` if the student has enrollments |
| GET | `/students/:id/enrollments` | enrollment history, newest first |
| GET | `/students/:id/attendance` | attendance % per enrollment (`attended_days`, `absent_days`, `total_instructional_days`, `attendance_percentage`, `attendance_threshold`) |
| GET | `/students/:id/results` | all results with `percentage` |

**POST/PUT body**
```json
{ "registration_no": "STU-1010",   // required, unique, max 30
  "first_name": "Sara",            // required
  "last_name": "Iqbal",            // required
  "date_of_birth": "2012-05-20",   // optional
  "gender": "Female",              // optional
  "admission_date": "2026-08-01",  // optional, default today
  "guardian_name": "Iqbal Ahmed",  // required
  "guardian_contact": "03001234567" } // required
```

---

### 5.3 Class sections

**Object:** `{ class_section_id, grade, section_name, academic_year, capacity, attendance_threshold, enrolled_count, seats_available }`

| Method | Path | Notes |
|---|---|---|
| GET | `/class-sections` | Query: `academic_year`, `grade`. Not paginated. |
| GET | `/class-sections/:id` | |
| POST | `/class-sections` | → 201 |
| PUT | `/class-sections/:id` | |
| DELETE | `/class-sections/:id` | 409 while enrollments/assessments exist |
| GET | `/class-sections/:id/students` | roster. `?status=Active` (default) \| `Completed` \| `Withdrawn` \| `All` |

**Body:** `{ "grade": "9", "section_name": "C", "academic_year": "2026-27", "capacity": 30, "attendance_threshold": 75 }`
(`attendance_threshold` optional, default 85. `grade + section_name + academic_year` must be unique.)

Roster row: `{ enrollment_id, student_id, registration_no, first_name, last_name, enrollment_date, status, parent_contact_status, parent_contact_date }`

---

### 5.4 Teachers

Object: `{ teacher_id, first_name, last_name, email, contact_number }`

| Method | Path | Notes |
|---|---|---|
| GET | `/teachers` | `?q=` searches name/email |
| GET | `/teachers/:id` | |
| POST | `/teachers` | body: `first_name`*, `last_name`*, `email`* (unique), `contact_number` |
| PUT | `/teachers/:id` | same body |
| DELETE | `/teachers/:id` | 409 if they own assessments/attendance |

### 5.5 Subjects

Object: `{ subject_id, subject_code, subject_name }`

| Method | Path | Notes |
|---|---|---|
| GET | `/subjects` | `?q=` searches code/name |
| GET | `/subjects/:id` | |
| POST | `/subjects` | body: `subject_code`* (unique), `subject_name`* |
| PUT | `/subjects/:id` | same body |
| DELETE | `/subjects/:id` | 409 if used by assessments |

---

### 5.6 Enrollments

**Object**
```json
{ "enrollment_id": 5, "student_id": 1, "registration_no": "STU-1001", "first_name": "Ali", "last_name": "Khan",
  "class_section_id": 2, "grade": "9", "section_name": "A", "academic_year": "2026-27",
  "enrollment_date": "2026-08-01", "status": "Active",
  "parent_contact_status": "Not Required", "parent_contact_date": null }
```

| Method | Path | Notes |
|---|---|---|
| GET | `/enrollments` | Query: `student_id`, `class_section_id`, `status`, `academic_year`, `parent_contact_status`, `page`, `limit`. Paginated. |
| GET | `/enrollments/:id` | |
| POST | `/enrollments` | body `{ student_id*, class_section_id*, enrollment_date? }` → 201. 422 if section full; 409 if student already has an Active enrollment |
| **POST** | **`/enrollments/promote`** | body `{ student_id*, new_class_section_id*, enrollment_date? }` → 201 with the **new** enrollment. Old one becomes `Completed` (history kept). Calls stored procedure `promote_student`. |
| PATCH | `/enrollments/:id/status` | body `{ "status": "Withdrawn" }` |
| PATCH | `/enrollments/:id/parent-contact` | body `{ "parent_contact_status": "Contacted", "parent_contact_date": "2026-11-20" }`. Date is optional (defaults to today) and is cleared automatically unless status is `Contacted`. |
| DELETE | `/enrollments/:id` | 409 if attendance/results exist → use status `Withdrawn` instead |

---

### 5.7 Attendance

**Daily sheet — `GET /attendance/roster?class_section_id=2&date=2026-11-02`** (both required)
```json
{ "success": true, "data": {
  "class_section": { "class_section_id": 2, "grade": "9", "section_name": "A", "academic_year": "2026-27",
                     "capacity": 30, "attendance_threshold": 75, "enrolled_count": 4, "seats_available": 26 },
  "date": "2026-11-02",
  "school_day": { "school_date": "2026-11-02", "is_instructional": true, "description": null },
  "can_mark": true,
  "students": [
    { "enrollment_id": 5, "student_id": 1, "registration_no": "STU-1001", "first_name": "Ali", "last_name": "Khan",
      "attendance_id": 12, "status": "Present", "remarks": null,
      "marked_by_teacher_id": 1, "marked_at": "2026-11-02T04:15:00.000Z" }
  ] } }
```
`status` / `attendance_id` are `null` for students not yet marked. `school_day` is `null` (and `can_mark` false) when the date is not in the calendar.

| Method | Path | Notes |
|---|---|---|
| GET | `/attendance/roster` | see above |
| GET | `/attendance` | history. Query: `enrollment_id`, `class_section_id`, `from`, `to`, `status`, `page`, `limit`. Row: `{ attendance_id, enrollment_id, student_id, registration_no, first_name, last_name, grade, section_name, attendance_date, status, marked_by_teacher_id, marked_by, marked_at, remarks }` |
| POST | `/attendance` | single entry → 201. Calls procedure `record_attendance`. 409 if already recorded (use PUT instead) |
| **POST** | **`/attendance/bulk`** | save the whole class sheet. **Atomic** (all or nothing). New entries are inserted, entries that already exist for that date are updated, so the page can be re-saved. Returns `{ class_section_id, attendance_date, total, inserted, updated }` |
| PUT | `/attendance/:id` | edit one entry (`status`, `marked_by_teacher_id`, `remarks`) |
| DELETE | `/attendance/:id` | |

**Single body:** `{ "enrollment_id": 5, "attendance_date": "2026-11-02", "status": "Present", "marked_by_teacher_id": 1, "remarks": "optional" }`

**Bulk body**
```json
{ "class_section_id": 2, "attendance_date": "2026-11-02", "marked_by_teacher_id": 1,
  "records": [
    { "enrollment_id": 5, "status": "Present" },
    { "enrollment_id": 6, "status": "Absent", "remarks": "Sick" } ] }
```
Every `enrollment_id` must be an **Active** student of that section (else 422 `INVALID_ENROLLMENTS`) and may appear once.

---

### 5.8 Assessments

**Object**
```json
{ "assessment_id": 1, "class_section_id": 2, "grade": "9", "section_name": "A", "academic_year": "2026-27",
  "subject_id": 2, "subject_code": "MTH101", "subject_name": "Mathematics",
  "teacher_id": 2, "teacher_name": "Fatima Noor",
  "assessment_name": "Math Midterm", "assessment_type": "Midterm", "assessment_date": "2026-11-17",
  "total_marks": 100, "results_entered": 4, "students_in_section": 4 }
```

| Method | Path | Notes |
|---|---|---|
| GET | `/assessments` | Query: `class_section_id`, `subject_id`, `teacher_id`, `academic_year`, `assessment_type`. Not paginated. |
| GET | `/assessments/:id` | |
| POST | `/assessments` | → 201 |
| PUT | `/assessments/:id` | |
| DELETE | `/assessments/:id` | 409 once results exist |
| GET | `/assessments/:id/results` | **mark sheet** → `{ assessment: {...}, students: [{ enrollment_id, student_id, registration_no, first_name, last_name, result_id, obtained_marks, remarks, total_marks }] }`. `result_id`/`obtained_marks` are `null` until entered. |

**Body:** `{ "class_section_id": 2, "subject_id": 2, "teacher_id": 2, "assessment_name": "Quiz 1", "assessment_type": "Quiz", "assessment_date": "2026-12-01", "total_marks": 20 }` (all required; `total_marks` > 0)

---

### 5.9 Results

| Method | Path | Notes |
|---|---|---|
| GET | `/results` | Query: `assessment_id`, `student_id`, `class_section_id`, `subject_id`, `page`, `limit`. Row: `{ result_id, enrollment_id, assessment_id, student_id, registration_no, first_name, last_name, grade, section_name, academic_year, subject_name, assessment_name, assessment_type, assessment_date, total_marks, obtained_marks, percentage, remarks }` |
| POST | `/results` | **create or update** one result (upsert). Calls procedure `save_academic_result`. Body `{ enrollment_id*, assessment_id*, obtained_marks*, remarks? }` → `{ result_id, enrollment_id, assessment_id, obtained_marks, remarks }` |
| **POST** | **`/results/bulk`** | save a whole mark sheet, **atomic**. Body `{ "assessment_id": 1, "results": [{ "enrollment_id": 5, "obtained_marks": 91, "remarks": "Great" }, ...] }` → `{ assessment_id, saved }` |
| DELETE | `/results/:id` | |

422 examples: *Obtained marks cannot exceed total marks (100)* · *Enrollment and assessment must belong to the same class section*.

---

### 5.10 School calendar

Object: `{ school_day_id, academic_year, school_date, is_instructional, description }`

| Method | Path | Notes |
|---|---|---|
| GET | `/school-days` | Query: `academic_year`, `from`, `to`, `is_instructional` (`true`/`false`) |
| POST | `/school-days` | body `{ academic_year*, school_date*, is_instructional?, description? }` → 201 |
| POST | `/school-days/generate` | body `{ academic_year*, start_date*, end_date*, holidays?: ["2026-12-25"] }` — Mon–Fri become instructional; weekends and `holidays` do not; existing dates are skipped. Max 400 days. → `{ requested_days, created, skipped_existing }` |
| PUT | `/school-days/:id` | body `{ is_instructional*, description? }`. 409 if you try to close a day that already has attendance |
| DELETE | `/school-days/:id` | 409 if attendance exists on that day |

> Attendance can only be marked on days in this table. If the frontend needs "today", make sure the calendar has been generated for the current period (`POST /school-days/generate`), otherwise `can_mark` will be `false`.

---

### 5.11 Reports

All are `GET`, not paginated (except missing-attendance), and return `{ data: [...], meta: { total } }`.

| Path | Filters | Returns (per row) |
|---|---|---|
| `/reports/attendance-summary` | `academic_year`, `grade`, `section_name`, `registration_no`, `enrollment_status` | `enrollment_id, student_id, registration_no, first_name, last_name, grade, section_name, academic_year, recorded_days, attended_days, absent_days, total_instructional_days, attendance_percentage, attendance_threshold, enrollment_status` |
| `/reports/section-attendance` | `academic_year` | `academic_year, grade, section_name, students, attendance_percentage, attendance_threshold, below_threshold` (good for a bar chart) |
| `/reports/low-attendance` | `academic_year`, `grade`, `section_name` | summary fields + `shortfall`, `parent_contact_status`, `parent_contact_date` |
| `/reports/missing-attendance` | `grade`, `section_name`, `from`, `to`, `page`, `limit` | `enrollment_id, registration_no, first_name, last_name, grade, section_name, school_date` — **paginated** |
| `/reports/academic-history` | `registration_no`, `academic_year` | `registration_no, first_name, last_name, grade, section_name, academic_year, subject_name, subject_code, assessment_name, assessment_type, assessment_date, total_marks, obtained_marks, percentage` |
| `/reports/assessment-performance` | `academic_year`, `class_section_id` | `assessment_id, assessment_name, assessment_type, assessment_date, subject_name, grade, section_name, academic_year, total_marks, results_entered, average_marks, lowest_marks, highest_marks, average_percentage` |

Notes on the attendance numbers: *attendance % = (Present + Late) ÷ instructional days up to today*. A student only appears in **low-attendance** once attendance has been recorded for **every** instructional day so far, and their % is under the section's threshold.

---

## 6. Typical flows

**Mark attendance**
1. `GET /class-sections?academic_year=2026-27` → section dropdown · `GET /teachers` → "marked by" dropdown
2. `GET /attendance/roster?class_section_id=2&date=2026-11-02` → render table, default unmarked rows to Present in the UI
3. `POST /attendance/bulk` → show `inserted/updated`, or the 422 message

**Enter marks**
1. `GET /assessments?class_section_id=2` → pick one
2. `GET /assessments/1/results` → editable table
3. `POST /results/bulk` → on 422 use `error.details.enrollment_id` to highlight the bad row

**Promote a student**
`GET /students/:id` (read `grade`/`section_name`) → pick next section from `GET /class-sections?academic_year=2027-28` → `POST /enrollments/promote`

---

## 7. Known limits (be aware, not bugs)

- No login / roles.
- The schema has no teacher ↔ class link, so any teacher can be chosen when marking attendance.
- `attendance_rate`, `attendance_percentage` are `null` when a section has no instructional days yet.
- Paginated lists report `total: 0` if you request a page beyond the last one.
- The seed calendar only covers **2–13 Nov 2026**; generate more days to mark later dates.

---

## 8. Developer scripts

| Command | What it does |
|---|---|
| `npm run dev` | start with auto-reload (nodemon) |
| `npm run smoke` | end-to-end API test (99 checks). Needs the server running; uses `API_URL` (default `http://localhost:5000`) |
| `npm run catalog` | regenerate `docs/SQL_QUERY_CATALOG.md` from `queries/*.js` |

Project layout: `routes/` (URL + validation) → `controllers/` (logic) → `queries/` (all SQL, one registry per area) → PostgreSQL. `middleware/errorHandler.js` converts database errors into the responses in §2.
