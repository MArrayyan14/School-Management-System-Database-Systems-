// End-to-end smoke test for the API.
//   1. start the backend (npm run dev) with a database loaded from /database/*.sql
//   2. node scripts/smoke-test.mjs            (optionally API_URL=http://localhost:5000)
// It creates its own TEST-* records and removes them again.
const BASE = process.env.API_URL || 'http://localhost:5000'
let passed = 0
let failed = 0

async function api(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  let json = null
  try { json = await res.json() } catch { /* empty */ }
  return { status: res.status, body: json, data: json?.data, error: json?.error }
}

function check(name, condition, extra = '') {
  if (condition) { passed++; console.log(`  PASS  ${name}`) }
  else { failed++; console.log(`  FAIL  ${name} ${extra}`) }
}
const section = (t) => console.log(`\n== ${t}`)

// ---------------------------------------------------------------- reads
section('Health / dashboard / lookups')
let r = await api('GET', '/api/health')
check('health connected', r.body?.status === 'success')

r = await api('GET', '/api/dashboard')
check('dashboard 200', r.status === 200, JSON.stringify(r.body))
check('dashboard: 6 students', r.data?.stats?.total_students === 6, JSON.stringify(r.data?.stats))
check('dashboard: ids/counts are numbers', typeof r.data?.stats?.total_students === 'number')
check('dashboard: attendance rate is a number', typeof r.data?.stats?.attendance_rate === 'number')
check('dashboard: 1 low-attendance student (STU-1004)',
  r.data?.low_attendance?.count === 1 && r.data.low_attendance.students[0].registration_no === 'STU-1004')
check('dashboard: 1 missing entry', r.data?.missing_attendance?.missing_entries === 1)
check('dashboard: recent students', r.data?.recent_students?.length === 5)
const YEAR = r.data.academic_year
check('dashboard: current year 2026-27', YEAR === '2026-27', YEAR)

r = await api('GET', '/api/academic-years')
check('academic-years', r.data?.years?.includes('2026-27') && r.data?.current === '2026-27')

section('Reports (read-only, run before any changes)')
r = await api('GET', '/api/reports/low-attendance')
check('low-attendance: STU-1004 + shortfall', r.data?.length === 1 && r.data[0].shortfall > 0, JSON.stringify(r.data))
r = await api('GET', '/api/reports/missing-attendance')
check('missing-attendance paginated (1 row, STU-1006)', r.data?.length === 1 && r.data[0].registration_no === 'STU-1006' && r.body.meta.total === 1)
r = await api('GET', '/api/reports/attendance-summary?grade=9&section_name=A')
check('attendance-summary 9-A', r.data?.length === 4, String(r.data?.length))
r = await api('GET', '/api/reports/section-attendance')
check('section-attendance', r.status === 200 && r.data.length >= 3)
r = await api('GET', '/api/reports/academic-history?registration_no=STU-1001')
check('academic-history STU-1001 (2 results, percentage)', r.data?.length === 2 && r.data[0].percentage > 0)
r = await api('GET', '/api/reports/assessment-performance')
check('assessment-performance', r.status === 200 && r.data.length === 4 && r.data[0].average_percentage !== undefined)

section('Students')
r = await api('GET', '/api/students?q=ali&sort=name')
check('search "ali" finds Ali/Mariam/Zain... (>=2)', r.data?.length >= 2 && r.body.meta.total >= 2)
r = await api('GET', '/api/students?page=1&limit=2')
check('pagination limit=2', r.data?.length === 2 && r.body.meta.total === 6 && r.body.meta.totalPages === 3)
check('student has current class', r.data?.[0].grade !== undefined)
r = await api('GET', '/api/students?class_section_id=1&enrollment_status=Completed')
check('filter by section + status', r.status === 200)
r = await api('GET', '/api/students/abc')
check('invalid id -> 400', r.status === 400 && r.error.code === 'VALIDATION_ERROR')
r = await api('GET', '/api/students/99999')
check('missing student -> 404', r.status === 404)

const sBody = { registration_no: 'TEST-9001', first_name: 'Test', last_name: 'Student',
  date_of_birth: '2012-02-02', gender: 'Female', guardian_name: 'Test Guardian', guardian_contact: '03000000000' }
r = await api('POST', '/api/students', sBody)
check('create student 201', r.status === 201 && r.data.student_id > 0, JSON.stringify(r.body))
const sid = r.data?.student_id
r = await api('POST', '/api/students', sBody)
check('duplicate registration -> 409', r.status === 409 && r.error.code === 'DUPLICATE')
r = await api('POST', '/api/students', { first_name: 'x' })
check('missing fields -> 400 with details', r.status === 400 && r.error.details.length >= 3)
r = await api('POST', '/api/students', { ...sBody, registration_no: 'TEST-9002', gender: 'Robot', date_of_birth: '2012-13-45' })
check('bad enum + bad date -> 400', r.status === 400 && r.error.details.some((d) => d.field === 'gender') && r.error.details.some((d) => d.field === 'date_of_birth'))
r = await api('PUT', `/api/students/${sid}`, { ...sBody, first_name: 'Tess' })
check('update student', r.status === 200 && r.data.first_name === 'Tess')
r = await api('GET', `/api/students/${sid}`)
check('get student', r.data?.first_name === 'Tess' && r.data.current_enrollment_id === null)
r = await api('GET', '/api/students/1/enrollments')
check('student 1 has 2 enrollments (history preserved)', r.data?.length === 2)
r = await api('GET', '/api/students/1/attendance')
check('student attendance summary', r.data?.length >= 1)
r = await api('GET', '/api/students/1/results')
check('student results', r.data?.length === 2)
r = await api('DELETE', '/api/students/1')
check('delete enrolled student -> 409 IN_USE', r.status === 409 && r.error.code === 'IN_USE')

section('Teachers / subjects / class sections')
r = await api('POST', '/api/teachers', { first_name: 'Tee', last_name: 'Cher', email: 'test.teacher@school.edu' })
check('create teacher', r.status === 201)
const tid = r.data?.teacher_id
r = await api('POST', '/api/teachers', { first_name: 'Tee', last_name: 'Cher', email: 'not-an-email' })
check('bad email -> 400', r.status === 400)
r = await api('PUT', `/api/teachers/${tid}`, { first_name: 'Tee', last_name: 'Cher', email: 'test.teacher@school.edu', contact_number: '0311' })
check('update teacher', r.data?.contact_number === '0311')
r = await api('GET', '/api/teachers?q=tee')
check('search teachers', r.data?.length === 1)
r = await api('POST', '/api/subjects', { subject_code: 'TST101', subject_name: 'Testing' })
check('create subject', r.status === 201)
const subId = r.data?.subject_id
r = await api('POST', '/api/subjects', { subject_code: 'TST101', subject_name: 'Dup' })
check('duplicate subject code -> 409', r.status === 409)
r = await api('GET', '/api/class-sections?academic_year=2026-27')
check('sections list with enrolled_count', r.data?.length === 3 && r.data.every((s) => typeof s.enrolled_count === 'number'))
const sec9A = r.data.find((s) => s.grade === '9' && s.section_name === 'A')
const sec9B = r.data.find((s) => s.grade === '9' && s.section_name === 'B')
check('9-A has 4 active students, 26 seats free', sec9A.enrolled_count === 4 && sec9A.seats_available === 26)
r = await api('POST', '/api/class-sections', { grade: '7', section_name: 'T', academic_year: '2026-27', capacity: 1 })
check('create section (default threshold 85)', r.status === 201 && r.data.attendance_threshold === 85)
const tinySec = r.data?.class_section_id
r = await api('POST', '/api/class-sections', { grade: '7', section_name: 'T', academic_year: '2026-27', capacity: 1 })
check('duplicate section -> 409', r.status === 409)
r = await api('POST', '/api/class-sections', { grade: '7', section_name: 'U', academic_year: '2026', capacity: 0 })
check('bad year/capacity -> 400', r.status === 400)
r = await api('GET', `/api/class-sections/${sec9A.class_section_id}/students`)
check('section roster', r.data?.length === 4)

section('Enrollments (trigger: capacity, procedure: promote_student)')
r = await api('POST', '/api/enrollments', { student_id: sid, class_section_id: tinySec })
check('enroll test student', r.status === 201 && r.data.status === 'Active', JSON.stringify(r.body))
const enrId = r.data?.enrollment_id
r = await api('POST', '/api/students', { ...sBody, registration_no: 'TEST-9003' })
const sid2 = r.data.student_id
r = await api('POST', '/api/enrollments', { student_id: sid2, class_section_id: tinySec })
check('TRIGGER: section full -> 422', r.status === 422 && /full/i.test(r.error.message), JSON.stringify(r.body))
r = await api('POST', '/api/enrollments', { student_id: sid, class_section_id: sec9B.class_section_id })
check('second ACTIVE enrollment blocked -> 409', r.status === 409 && r.error.code === 'DUPLICATE', JSON.stringify(r.body))
r = await api('POST', '/api/enrollments', { student_id: 99999, class_section_id: sec9B.class_section_id })
check('unknown student -> 400 INVALID_REFERENCE', r.status === 400 && r.error.code === 'INVALID_REFERENCE', JSON.stringify(r.body))
r = await api('POST', '/api/enrollments', { student_id: sid2, class_section_id: 99999 })
check('unknown section -> 400 INVALID_REFERENCE', r.status === 400 && r.error.code === 'INVALID_REFERENCE', JSON.stringify(r.body))
r = await api('PATCH', `/api/enrollments/${enrId}/parent-contact`, { parent_contact_status: 'Contacted', parent_contact_date: '2026-11-20' })
check('parent contact Contacted + date', r.data?.parent_contact_status === 'Contacted' && r.data.parent_contact_date === '2026-11-20')
r = await api('PATCH', `/api/enrollments/${enrId}/parent-contact`, { parent_contact_status: 'Pending', parent_contact_date: '2026-11-20' })
check('parent contact Pending clears date (no CHECK error)', r.status === 200 && r.data.parent_contact_date === null)
r = await api('GET', `/api/enrollments?student_id=${sid}`)
check('list enrollments by student', r.data?.length === 1 && r.body.meta.total === 1)
r = await api('POST', '/api/enrollments/promote', { student_id: sid, new_class_section_id: sec9B.class_section_id })
check('PROCEDURE promote_student', r.status === 201 && r.data.class_section_id === sec9B.class_section_id && r.data.status === 'Active', JSON.stringify(r.body))
r = await api('GET', `/api/students/${sid}/enrollments`)
check('promotion kept old enrollment as Completed', r.data?.length === 2 && r.data.some((e) => e.status === 'Completed'))
r = await api('POST', '/api/enrollments/promote', { student_id: sid2, new_class_section_id: sec9B.class_section_id })
check('promote without active enrollment -> 422', r.status === 422 && /active enrollment/i.test(r.error.message))
r = await api('PATCH', `/api/enrollments/${r.data?.enrollment_id ?? 1}/status`, { status: 'Bogus' })
check('bad status -> 400', r.status === 400)

section('Assessments & results (procedure: save_academic_result, trigger: validate_academic_result)')
const sec9AId = sec9A.class_section_id
r = await api('POST', '/api/assessments', { class_section_id: sec9AId, subject_id: subId, teacher_id: tid,
  assessment_name: 'TEST Quiz', assessment_type: 'Quiz', assessment_date: '2026-12-01', total_marks: 20 })
check('create assessment', r.status === 201 && r.data.students_in_section === 4, JSON.stringify(r.body))
const asmId = r.data?.assessment_id
r = await api('POST', '/api/assessments', { class_section_id: sec9AId, subject_id: subId, teacher_id: tid,
  assessment_name: 'bad', assessment_type: 'Quiz', assessment_date: '2026-12-01', total_marks: 0 })
check('total_marks 0 -> 400', r.status === 400)
r = await api('GET', `/api/assessments?class_section_id=${sec9AId}`)
check('list assessments by section', r.data?.length === 3)
r = await api('GET', `/api/assessments/${asmId}/results`)
check('mark sheet: 4 students, none entered', r.data?.students?.length === 4 && r.data.students.every((s) => s.result_id === null))
const enrollmentIds = r.data.students.map((s) => s.enrollment_id)
r = await api('POST', '/api/results', { enrollment_id: enrollmentIds[0], assessment_id: asmId, obtained_marks: 18, remarks: 'Great' })
check('PROCEDURE save_academic_result (insert)', r.status === 200 && r.data.obtained_marks === 18)
r = await api('POST', '/api/results', { enrollment_id: enrollmentIds[0], assessment_id: asmId, obtained_marks: 19 })
check('save again = upsert/update', r.data?.obtained_marks === 19 && r.data.remarks === null)
r = await api('POST', '/api/results', { enrollment_id: enrollmentIds[0], assessment_id: asmId, obtained_marks: 25 })
check('TRIGGER: marks > total -> 422', r.status === 422 && /cannot exceed/i.test(r.error.message), JSON.stringify(r.body))
r = await api('POST', '/api/results', { enrollment_id: 6, assessment_id: asmId, obtained_marks: 5 })
check('TRIGGER: section mismatch -> 422', r.status === 422 && /same class section/i.test(r.error.message), JSON.stringify(r.body))
r = await api('POST', '/api/results/bulk', { assessment_id: asmId, results: enrollmentIds.map((e, i) => ({ enrollment_id: e, obtained_marks: 10 + i })) })
check('bulk results saved', r.data?.saved === 4, JSON.stringify(r.body))
r = await api('POST', '/api/results/bulk', { assessment_id: asmId, results: [
  { enrollment_id: enrollmentIds[0], obtained_marks: 1 }, { enrollment_id: enrollmentIds[1], obtained_marks: 99 }] })
check('bulk with one bad row -> 422 with context', r.status === 422 && r.error.details?.enrollment_id === enrollmentIds[1])
r = await api('GET', `/api/results?assessment_id=${asmId}`)
check('bulk is ATOMIC (row 0 was rolled back, still 10)', r.data?.find((x) => x.enrollment_id === enrollmentIds[0])?.obtained_marks === 10 && r.body.meta.total === 4)
r = await api('DELETE', `/api/assessments/${asmId}`)
check('delete assessment with results -> 409', r.status === 409)
const resultIds = (await api('GET', `/api/results?assessment_id=${asmId}`)).data.map((x) => x.result_id)
for (const id of resultIds) await api('DELETE', `/api/results/${id}`)
r = await api('PUT', `/api/assessments/${asmId}`, { class_section_id: sec9AId, subject_id: subId, teacher_id: tid,
  assessment_name: 'TEST Quiz 2', assessment_type: 'Quiz', assessment_date: '2026-12-02', total_marks: 25 })
check('update assessment', r.data?.assessment_name === 'TEST Quiz 2' && r.data.total_marks === 25)
r = await api('DELETE', `/api/assessments/${asmId}`)
check('delete assessment after results removed', r.status === 200)

section('School calendar & attendance (procedure: record_attendance, trigger: validate_attendance_day)')
r = await api('GET', `/api/attendance/roster?class_section_id=${sec9AId}&date=2026-11-02`)
check('roster: school day, can_mark, 4 students', r.data?.can_mark === true && r.data.students.length === 4 && r.data.students[0].status !== null)
r = await api('GET', `/api/attendance/roster?class_section_id=${sec9AId}&date=2026-11-09`)
check('roster: Nov 9 holiday -> can_mark false', r.data?.can_mark === false)
r = await api('GET', `/api/attendance/roster?class_section_id=${sec9AId}&date=2030-01-01`)
check('roster: date not in calendar -> school_day null', r.data?.school_day === null && r.data.can_mark === false)
const rosterEnr = (await api('GET', `/api/attendance/roster?class_section_id=${sec9AId}&date=2026-11-02`)).data.students.map((s) => s.enrollment_id)

r = await api('POST', '/api/attendance', { enrollment_id: rosterEnr[0], attendance_date: '2026-11-09', status: 'Present', marked_by_teacher_id: tid })
check('TRIGGER: non-instructional day -> 422', r.status === 422 && /instructional/i.test(r.error.message), JSON.stringify(r.body))
r = await api('POST', '/api/attendance', { enrollment_id: rosterEnr[0], attendance_date: '2026-11-02', status: 'Present', marked_by_teacher_id: tid })
check('duplicate attendance -> 409', r.status === 409 && r.error.code === 'DUPLICATE')
r = await api('POST', '/api/attendance', { enrollment_id: rosterEnr[0], attendance_date: '2026-11-02', status: 'Sick', marked_by_teacher_id: tid })
check('bad status -> 400', r.status === 400)

r = await api('POST', '/api/school-days/generate', { academic_year: '2026-27', start_date: '2027-01-04', end_date: '2027-01-10', holidays: ['2027-01-06'] })
check('generate calendar Jan 4-10 2027', r.status === 201 && r.data.created === 7, JSON.stringify(r.body))
r = await api('POST', '/api/school-days/generate', { academic_year: '2026-27', start_date: '2027-01-04', end_date: '2027-01-10' })
check('generate again skips existing', r.data?.created === 0 && r.data.skipped_existing === 7)
r = await api('GET', '/api/school-days?academic_year=2026-27&from=2027-01-04&to=2027-01-10')
check('calendar list: 7 days, 4 instructional', r.data?.length === 7 && r.data.filter((d) => d.is_instructional).length === 4, JSON.stringify(r.data?.map((d) => [d.school_date, d.is_instructional])))
const day = Object.fromEntries(r.data.map((d) => [d.school_date, d]))

r = await api('POST', '/api/attendance/bulk', { class_section_id: sec9AId, attendance_date: '2027-01-04', marked_by_teacher_id: tid,
  records: rosterEnr.map((e, i) => ({ enrollment_id: e, status: i === 0 ? 'Absent' : 'Present', remarks: i === 0 ? 'sick' : undefined })) })
check('PROCEDURE record_attendance: bulk insert 4', r.data?.inserted === 4 && r.data.updated === 0, JSON.stringify(r.body))
r = await api('POST', '/api/attendance/bulk', { class_section_id: sec9AId, attendance_date: '2027-01-04', marked_by_teacher_id: tid,
  records: rosterEnr.map((e) => ({ enrollment_id: e, status: 'Late' })) })
check('bulk re-submit updates 4, inserts 0', r.data?.inserted === 0 && r.data.updated === 4)
r = await api('POST', '/api/attendance/bulk', { class_section_id: sec9AId, attendance_date: '2027-01-06', marked_by_teacher_id: tid,
  records: rosterEnr.map((e) => ({ enrollment_id: e, status: 'Present' })) })
check('bulk on holiday -> 422 (trigger), nothing saved', r.status === 422 && /instructional/i.test(r.error.message) && r.error.details?.index === 0)
r = await api('POST', '/api/attendance/bulk', { class_section_id: sec9AId, attendance_date: '2027-01-05', marked_by_teacher_id: tid,
  records: [{ enrollment_id: rosterEnr[0], status: 'Present' }, { enrollment_id: 6, status: 'Present' }] })
check('bulk with foreign enrollment -> 422 INVALID_ENROLLMENTS', r.status === 422 && r.error.code === 'INVALID_ENROLLMENTS' && r.error.details.invalid_enrollment_ids[0] === 6)
r = await api('POST', '/api/attendance/bulk', { class_section_id: sec9AId, attendance_date: '2027-01-05', marked_by_teacher_id: tid,
  records: [{ enrollment_id: rosterEnr[0], status: 'Present' }, { enrollment_id: rosterEnr[0], status: 'Absent' }] })
check('bulk duplicate ids -> 400', r.status === 400)

r = await api('POST', '/api/attendance', { enrollment_id: rosterEnr[1], attendance_date: '2027-01-05', status: 'Present', marked_by_teacher_id: tid, remarks: 'single' })
check('single record_attendance 201', r.status === 201 && r.data.remarks === 'single', JSON.stringify(r.body))
const attId = r.data?.attendance_id
r = await api('PUT', `/api/attendance/${attId}`, { status: 'Absent', marked_by_teacher_id: tid, remarks: 'corrected' })
check('update attendance', r.data?.status === 'Absent' && r.data.remarks === 'corrected')
r = await api('GET', `/api/attendance?class_section_id=${sec9AId}&from=2027-01-01&to=2027-01-31&limit=50`)
check('attendance list filters + paginated meta', r.data?.length === 5 && r.body.meta.total === 5, String(r.data?.length))
r = await api('GET', `/api/attendance?status=Absent&enrollment_id=${rosterEnr[1]}&from=2027-01-01`)
check('attendance list status filter', r.data?.length === 1)

r = await api('PUT', `/api/school-days/${day['2027-01-04'].school_day_id}`, { is_instructional: false })
check('cannot close a day that has attendance -> 409', r.status === 409)
r = await api('DELETE', `/api/school-days/${day['2027-01-04'].school_day_id}`)
check('cannot delete a day that has attendance -> 409', r.status === 409)
r = await api('PUT', `/api/school-days/${day['2027-01-08'].school_day_id}`, { is_instructional: false, description: 'Closed' })
check('close an empty day', r.data?.is_instructional === false && r.data.description === 'Closed')

// ---------------------------------------------------------------- cleanup
section('Cleanup')
const toDelete = (await api('GET', `/api/attendance?from=2027-01-01&limit=100`)).data
for (const a of toDelete) await api('DELETE', `/api/attendance/${a.attendance_id}`)
for (const d of Object.values(day)) await api('DELETE', `/api/school-days/${d.school_day_id}`)
check('calendar cleaned', (await api('GET', '/api/school-days?from=2027-01-01&to=2027-12-31')).data.length === 0)
for (const e of (await api('GET', `/api/enrollments?student_id=${sid}`)).data) await api('DELETE', `/api/enrollments/${e.enrollment_id}`)
await api('DELETE', `/api/enrollments/${enrId}`)
r = await api('DELETE', `/api/students/${sid}`); check('delete test student', r.status === 200, JSON.stringify(r.body))
r = await api('DELETE', `/api/students/${sid2}`); check('delete test student 2', r.status === 200)
r = await api('DELETE', `/api/class-sections/${tinySec}`); check('delete test section', r.status === 200, JSON.stringify(r.body))
r = await api('DELETE', `/api/teachers/${tid}`); check('delete test teacher', r.status === 200, JSON.stringify(r.body))
r = await api('DELETE', `/api/subjects/${subId}`); check('delete test subject', r.status === 200)
r = await api('GET', '/api/nope')
check('unknown route -> 404 JSON', r.status === 404 && r.error.code === 'ROUTE_NOT_FOUND')
r = await fetch(`${BASE}/api/students`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad json' })
check('malformed JSON -> 400', r.status === 400)

console.log(`\n${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
