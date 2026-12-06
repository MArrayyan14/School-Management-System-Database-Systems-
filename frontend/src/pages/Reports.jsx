import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { Banner } from '../components/common/Ui'
import { useAuth } from '../context/AuthContext'

const YEAR = { name: 'academic_year', label: 'Academic year', placeholder: '2026-27' }
const GRADE = { name: 'grade', label: 'Grade', placeholder: '9' }
const SECTION = { name: 'section_name', label: 'Section', placeholder: 'A' }
const REG = { name: 'registration_no', label: 'Registration no.', placeholder: 'STU-1001' }
const FROM = { name: 'from', label: 'From', type: 'date' }
const TO = { name: 'to', label: 'To', type: 'date' }

const nameOf = (r) => `${r.first_name} ${r.last_name}`
const classOf = (r) => `${r.grade}-${r.section_name}`

const TONES = {
  green: 'bg-green-50 text-green-700',
  red: 'bg-red-50 text-red-700',
  orange: 'bg-orange-50 text-orange-700',
  slate: 'bg-slate-100 text-slate-600',
}

function Badge({ tone, children }) {
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-medium ${TONES[tone]}`}>{children}</span>
  )
}

function attendanceBadge(value, threshold) {
  if (value === null || value === undefined) return <Badge tone="slate">—</Badge>
  return (
    <Badge tone={Number(value) < Number(threshold) ? 'red' : 'green'}>{value}%</Badge>
  )
}

function scoreBadge(value) {
  if (value === null || value === undefined) return <Badge tone="slate">—</Badge>
  const p = Number(value)
  return <Badge tone={p >= 75 ? 'green' : p >= 50 ? 'orange' : 'red'}>{p}%</Badge>
}

function Bar({ value, threshold }) {
  if (value === null || value === undefined) return <span className="text-slate-400">—</span>
  const v = Math.max(0, Math.min(100, Number(value)))
  const low = Number(value) < Number(threshold)
  return (
    <div className="flex items-center gap-2">
      <div className="relative h-2 w-32 rounded-full bg-slate-100">
        <div
          className={`h-2 rounded-full ${low ? 'bg-red-500' : 'bg-green-500'}`}
          style={{ width: `${v}%` }}
        />
        <div
          className="absolute top-[-2px] h-3 w-0.5 bg-slate-700"
          style={{ left: `${Math.min(100, Number(threshold))}%` }}
          title={`Threshold ${threshold}%`}
        />
      </div>
      <span className="text-xs text-slate-600">{value}%</span>
    </div>
  )
}

const REPORTS = [
  {
    key: 'attendance-summary',
    label: 'Attendance summary',
    filters: [YEAR, GRADE, SECTION, REG],
    columns: [
      { label: 'Reg. no.', render: (r) => r.registration_no },
      { label: 'Student', render: nameOf },
      { label: 'Class', render: classOf },
      { label: 'Year', render: (r) => r.academic_year },
      {
        label: 'Attended',
        render: (r) => `${r.attended_days ?? 0} / ${r.total_instructional_days ?? 0}`,
      },
      { label: 'Absent', render: (r) => r.absent_days ?? 0 },
      {
        label: 'Attendance',
        render: (r) => attendanceBadge(r.attendance_percentage, r.attendance_threshold),
      },
      { label: 'Threshold', render: (r) => `${r.attendance_threshold}%` },
      { label: 'Status', render: (r) => r.enrollment_status },
    ],
  },
  {
    key: 'section-attendance',
    label: 'Section attendance',
    filters: [YEAR],
    columns: [
      { label: 'Class', render: classOf },
      { label: 'Year', render: (r) => r.academic_year },
      { label: 'Students', render: (r) => r.students },
      {
        label: 'Attendance (line = threshold)',
        render: (r) => <Bar value={r.attendance_percentage} threshold={r.attendance_threshold} />,
      },
      { label: 'Threshold', render: (r) => `${r.attendance_threshold}%` },
      {
        label: 'Below threshold',
        render: (r) => <Badge tone={r.below_threshold ? 'red' : 'green'}>{r.below_threshold ? 'Yes' : 'No'}</Badge>,
      },
    ],
  },
  {
    key: 'low-attendance',
    label: 'Low attendance',
    note: 'A student appears here only once attendance has been recorded for every instructional day so far, and their percentage is under the section threshold.',
    filters: [YEAR, GRADE, SECTION],
    columns: [
      { label: 'Reg. no.', render: (r) => r.registration_no },
      { label: 'Student', render: nameOf },
      { label: 'Class', render: classOf },
      {
        label: 'Attendance',
        render: (r) => attendanceBadge(r.attendance_percentage, r.attendance_threshold),
      },
      { label: 'Threshold', render: (r) => `${r.attendance_threshold}%` },
      { label: 'Shortfall', render: (r) => (r.shortfall != null ? `${r.shortfall}%` : '—') },
      {
        label: 'Parent contact',
        render: (r) => (
          <span>
            {r.parent_contact_status}
            {r.parent_contact_date ? ` (${r.parent_contact_date})` : ''}
          </span>
        ),
      },
    ],
  },
  {
    key: 'missing-attendance',
    label: 'Missing attendance',
    paginated: true,
    filters: [GRADE, SECTION, FROM, TO],
    columns: [
      { label: 'Reg. no.', render: (r) => r.registration_no },
      { label: 'Student', render: nameOf },
      { label: 'Class', render: classOf },
      { label: 'Missing date', render: (r) => r.school_date },
    ],
  },
  {
    key: 'academic-history',
    label: 'Academic history',
    filters: [REG, YEAR],
    columns: [
      { label: 'Reg. no.', render: (r) => r.registration_no },
      { label: 'Student', render: nameOf },
      { label: 'Class / year', render: (r) => `${classOf(r)} · ${r.academic_year}` },
      { label: 'Subject', render: (r) => r.subject_name },
      {
        label: 'Assessment',
        render: (r) => (
          <div>
            <div>{r.assessment_name}</div>
            <div className="text-xs text-slate-400">
              {r.assessment_type} · {r.assessment_date}
            </div>
          </div>
        ),
      },
      { label: 'Marks', render: (r) => `${r.obtained_marks}/${r.total_marks}` },
      { label: 'Percentage', render: (r) => scoreBadge(r.percentage) },
    ],
  },
  {
    key: 'assessment-performance',
    label: 'Assessment performance',
    filters: [YEAR],
    columns: [
      {
        label: 'Assessment',
        render: (r) => (
          <div>
            <div>{r.assessment_name}</div>
            <div className="text-xs text-slate-400">
              {r.assessment_type} · {r.assessment_date}
            </div>
          </div>
        ),
      },
      { label: 'Subject', render: (r) => r.subject_name },
      { label: 'Class', render: classOf },
      { label: 'Results entered', render: (r) => r.results_entered },
      { label: 'Average', render: (r) => r.average_marks ?? '—' },
      { label: 'Lowest', render: (r) => r.lowest_marks ?? '—' },
      { label: 'Highest', render: (r) => r.highest_marks ?? '—' },
      { label: 'Average %', render: (r) => scoreBadge(r.average_percentage) },
    ],
  },
]

function clean(obj) {
  const out = {}
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== '' && v !== undefined && v !== null) out[k] = v
  })
  return out
}

export default function Reports() {
  const { isTeacher } = useAuth()
  const [activeKey, setActiveKey] = useState(REPORTS[0].key)
  const [draft, setDraft] = useState({})
  const [applied, setApplied] = useState({})
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const report = REPORTS.find((r) => r.key === activeKey)
  const TEACHER_REPORTS = ['attendance-summary', 'section-attendance', 'assessment-performance']
  const visibleReports = isTeacher ? REPORTS.filter((r) => TEACHER_REPORTS.includes(r.key)) : REPORTS

  useEffect(() => {
    let cancelled = false

    async function run() {
      try {
        setLoading(true)
        setError(null)
        const params = { ...applied }
        if (report.paginated) {
          params.page = page
          params.limit = 15
        }
        const res = await api.get(`/reports/${report.key}`, { params })
        if (!cancelled) {
          setRows(res.data)
          setMeta(res.meta ?? {})
        }
      } catch (err) {
        if (!cancelled) {
          setRows([])
          setError(err.message || 'Failed to load the report')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [activeKey, applied, page]) // eslint-disable-line react-hooks/exhaustive-deps

  function switchTab(key) {
    setActiveKey(key)
    setDraft({})
    setApplied({})
    setPage(1)
  }

  function apply(e) {
    e.preventDefault()
    setApplied(clean(draft))
    setPage(1)
  }

  function reset() {
    setDraft({})
    setApplied({})
    setPage(1)
  }

  const inputCls =
    'rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500'

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Reports</h1>
        <p className="mt-1 text-sm text-slate-500">
          Attendance and academic reports generated from the database.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200">
        {visibleReports.map((r) => (
          <button
            key={r.key}
            onClick={() => switchTab(r.key)}
            className={`border-b-2 px-4 py-2 text-sm font-medium ${
              activeKey === r.key
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      <Banner kind="error" text={error} onClose={() => setError(null)} />

      {report.note && <p className="text-xs text-slate-500">{report.note}</p>}

      <form onSubmit={apply} className="flex flex-wrap items-end gap-3">
        {report.filters.map((f) => (
          <div key={f.name}>
            <label className="text-xs font-medium text-slate-600">{f.label}</label>
            <input
              type={f.type || 'text'}
              placeholder={f.placeholder}
              value={draft[f.name] ?? ''}
              onChange={(e) => setDraft((d) => ({ ...d, [f.name]: e.target.value }))}
              className={`mt-1 block w-40 ${inputCls}`}
            />
          </div>
        ))}
        <button
          type="submit"
          className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          Apply
        </button>
        <button
          type="button"
          onClick={reset}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
        >
          Clear
        </button>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading report...</p>
        ) : rows.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-400">
            No rows for this report and filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-400">
                  {report.columns.map((c) => (
                    <th key={c.label} className="px-5 py-3 font-medium">
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-b border-slate-50 last:border-0">
                    {report.columns.map((c) => (
                      <td key={c.label} className="px-5 py-3 text-slate-600">
                        {c.render(r)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
          <span>
            {report.paginated
              ? `Page ${meta.page ?? 1} of ${meta.totalPages || 1} · ${meta.total ?? 0} rows`
              : `${meta.total ?? rows.length} row${(meta.total ?? rows.length) === 1 ? '' : 's'}`}
          </span>
          {report.paginated && (
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="rounded-lg border border-slate-200 px-3 py-1 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={page >= (meta.totalPages || 1)}
                onClick={() => setPage(page + 1)}
                className="rounded-lg border border-slate-200 px-3 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}