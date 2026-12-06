// Run from the frontend folder:  node apply-role-patches.mjs
// Adds role-based hiding of buttons to the existing pages. Safe to run twice.
import fs from 'node:fs'
import path from 'node:path'

const AUTH_IMPORT = "import { useAuth } from '../context/AuthContext'"

// Each patch: [exact single line text to find, text to replace it with]
const PATCHES = {
  'Students.jsx': [
    ["import { studentService, classSectionService } from '../services/studentService'",
     "import { studentService, classSectionService } from '../services/studentService'\n" + AUTH_IMPORT],
    ['export default function Students() {',
     'export default function Students() {\n  const { adminOnly } = useAuth()'],
    ['onClick={openCreate}', 'onClick={openCreate}\n          style={adminOnly}'],
    ['<div className="flex justify-end gap-2">', '<div className="flex justify-end gap-2" style={adminOnly}>'],
  ],
  'Assessments.jsx': [
    ["} from '../components/common/Ui'", "} from '../components/common/Ui'\n" + AUTH_IMPORT],
    ['export default function Assessments() {',
     'export default function Assessments() {\n  const { adminOnly, writerOnly } = useAuth()'],
    ["onClick={() => openModal('create')}", "onClick={() => openModal('create')}\n          style={adminOnly}"],
    ["onClick={() => openModal('edit', r)}", "onClick={() => openModal('edit', r)}\n                          style={adminOnly}"],
    ["onClick={() => openModal('delete', r)}", "onClick={() => openModal('delete', r)}\n                          style={adminOnly}"],
    ['to={`/assessments/${r.assessment_id}/marks`}', 'to={`/assessments/${r.assessment_id}/marks`}\n                          style={writerOnly}'],
  ],
  'Results.jsx': [
    ["import { Banner } from '../components/common/Ui'", "import { Banner } from '../components/common/Ui'\n" + AUTH_IMPORT],
    ['export default function Results() {', 'export default function Results() {\n  const { adminOnly } = useAuth()'],
    ['onClick={() => remove(r)}', 'onClick={() => remove(r)}\n                        style={adminOnly}'],
  ],
  'Attendance.jsx': [
    ["import { X } from 'lucide-react'", "import { X } from 'lucide-react'\n" + AUTH_IMPORT],
    ['function MarkAttendance({ sections, teachers }) {',
     'function MarkAttendance({ sections, teachers }) {\n  const { user, isTeacher, adminOnly } = useAuth()'],
    ["const [teacherId, setTeacherId] = useState('')",
     "const [teacherId, setTeacherId] = useState(user?.teacher_id ? String(user.teacher_id) : '')"],
    ['onChange={(e) => setTeacherId(e.target.value)}',
     'onChange={(e) => setTeacherId(e.target.value)}\n            disabled={isTeacher}'],
    ['onClick={addToCalendar}', 'onClick={addToCalendar}\n                style={adminOnly}'],
    ['function History({ sections }) {', 'function History({ sections }) {\n  const { adminOnly } = useAuth()'],
    ['onClick={() => remove(r)}', 'onClick={() => remove(r)}\n                        style={adminOnly}'],
    ['export default function Attendance() {',
     'export default function Attendance() {\n  const { isDeptHead, writerOnly } = useAuth()'],
    ["const [tab, setTab] = useState('mark')", "const [tab, setTab] = useState(isDeptHead ? 'history' : 'mark')"],
    ["onClick={() => setTab('mark')}", "onClick={() => setTab('mark')} style={writerOnly}"],
  ],
  'Reports.jsx': [
    ["import { Banner } from '../components/common/Ui'", "import { Banner } from '../components/common/Ui'\n" + AUTH_IMPORT],
    ['export default function Reports() {', 'export default function Reports() {\n  const { isTeacher } = useAuth()'],
    ['const report = REPORTS.find((r) => r.key === activeKey)',
     'const report = REPORTS.find((r) => r.key === activeKey)\n' +
     "  const TEACHER_REPORTS = ['attendance-summary', 'section-attendance', 'assessment-performance']\n" +
     '  const visibleReports = isTeacher ? REPORTS.filter((r) => TEACHER_REPORTS.includes(r.key)) : REPORTS'],
    ['{REPORTS.map((r) => (', '{visibleReports.map((r) => ('],
  ],
}

const pagesDir = path.join('src', 'pages')
let problems = 0

for (const [file, patches] of Object.entries(PATCHES)) {
  const full = path.join(pagesDir, file)
  if (!fs.existsSync(full)) {
    console.log(`MISSING  ${file} (not found in src/pages)`)
    problems++
    continue
  }
  let text = fs.readFileSync(full, 'utf8')
  if (text.includes("from '../context/AuthContext'")) {
    console.log(`SKIPPED  ${file} (already patched)`)
    continue
  }
  const failures = []
  for (const [find, replace] of patches) {
    const count = text.split(find).length - 1
    if (count !== 1) failures.push(`   - expected 1 match, found ${count}: ${find}`)
    else text = text.replace(find, () => replace)
  }
  if (failures.length) {
    console.log(`FAILED   ${file} (nothing was changed in this file)\n${failures.join('\n')}`)
    problems++
  } else {
    fs.writeFileSync(full, text, 'utf8')
    console.log(`PATCHED  ${file}`)
  }
}

console.log(problems ? '\nSome files need attention: copy the lines above and send them to Claude.' : '\nAll done.')
