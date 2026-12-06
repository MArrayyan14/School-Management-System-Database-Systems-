// Who may call what. The Administrator can do everything, so only the
// other two roles are listed here. Anything not listed is refused.
//
//  Teacher          - view school data, mark attendance, enter marks,
//                     see attendance and assessment-performance reports.
//  Department Head  - read-only oversight: view school data and ALL reports.

const ADMIN = 'Administrator'
const TEACHER = 'Teacher'
const DEPT_HEAD = 'Department Head'

const READ_DATA =
  /^\/(dashboard|academic-years|students|class-sections|teachers|subjects|assessments|results|attendance|school-days)(\/.*)?$/

const RULES = [
  { method: 'GET', path: READ_DATA, roles: [TEACHER, DEPT_HEAD] },
  {
    method: 'GET',
    path: /^\/reports\/(attendance-summary|section-attendance|assessment-performance)$/,
    roles: [TEACHER, DEPT_HEAD],
  },
  {
    method: 'GET',
    path: /^\/reports\/(low-attendance|missing-attendance|academic-history)$/,
    roles: [DEPT_HEAD],
  },
  { method: 'POST', path: /^\/attendance\/bulk$/, roles: [TEACHER] },
  { method: 'POST', path: /^\/results\/bulk$/, roles: [TEACHER] },
]

function isAllowed(role, method, path) {
  if (role === ADMIN) return true
  const clean = path.replace(/\/+$/, '') || '/'
  return RULES.some((r) => r.method === method && r.path.test(clean) && r.roles.includes(role))
}

export { isAllowed, ADMIN, TEACHER, DEPT_HEAD }
