import { useCallback, useEffect, useState } from 'react'
import { resultService, assessmentService, subjectService } from '../services/assessmentService'
import { classSectionService } from '../services/studentService'
import { Banner } from '../components/common/Ui'
import { useAuth } from '../context/AuthContext'

function pctStyle(p) {
  if (p >= 75) return 'bg-green-50 text-green-700'
  if (p >= 50) return 'bg-orange-50 text-orange-700'
  return 'bg-red-50 text-red-700'
}

export default function Results() {
  const { adminOnly } = useAuth()
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 })
  const [assessments, setAssessments] = useState([])
  const [sections, setSections] = useState([])
  const [subjects, setSubjects] = useState([])

  const [assessmentFilter, setAssessmentFilter] = useState('')
  const [sectionFilter, setSectionFilter] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('')
  const [page, setPage] = useState(1)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  useEffect(() => {
    Promise.all([assessmentService.list(), classSectionService.list(), subjectService.list()])
      .then(([a, se, su]) => {
        setAssessments(a.data)
        setSections(se.data)
        setSubjects(su.data)
      })
      .catch((err) => setError(err.message || 'Failed to load filters'))
  }, [])

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const params = { page, limit: 15 }
      if (assessmentFilter) params.assessment_id = assessmentFilter
      if (sectionFilter) params.class_section_id = sectionFilter
      if (subjectFilter) params.subject_id = subjectFilter
      const res = await resultService.list(params)
      setRows(res.data)
      setMeta(res.meta)
    } catch (err) {
      setError(err.message || 'Failed to load results')
    } finally {
      setLoading(false)
    }
  }, [page, assessmentFilter, sectionFilter, subjectFilter])

  useEffect(() => {
    load()
  }, [load])

  async function remove(row) {
    const ok = window.confirm(
      `Delete the result for ${row.first_name} ${row.last_name} in ${row.assessment_name}?`
    )
    if (!ok) return
    try {
      await resultService.remove(row.result_id)
      setMessage('Result deleted.')
      await load()
    } catch (err) {
      setError(err.message || 'Could not delete the result')
    }
  }

  function filterChange(setter) {
    return (e) => {
      setter(e.target.value)
      setPage(1)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Academic Results</h1>
        <p className="mt-1 text-sm text-slate-500">
          {meta.total} result{meta.total === 1 ? '' : 's'} found. Enter or edit marks from the
          Assessments page.
        </p>
      </div>

      <Banner kind="success" text={message} onClose={() => setMessage(null)} />
      <Banner kind="error" text={error} onClose={() => setError(null)} />

      <div className="flex flex-wrap gap-3">
        <select
          value={assessmentFilter}
          onChange={filterChange(setAssessmentFilter)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All assessments</option>
          {assessments.map((a) => (
            <option key={a.assessment_id} value={a.assessment_id}>
              {a.assessment_name} ({a.grade}-{a.section_name})
            </option>
          ))}
        </select>
        <select
          value={sectionFilter}
          onChange={filterChange(setSectionFilter)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All classes</option>
          {sections.map((s) => (
            <option key={s.class_section_id} value={s.class_section_id}>
              {s.grade}-{s.section_name} ({s.academic_year})
            </option>
          ))}
        </select>
        <select
          value={subjectFilter}
          onChange={filterChange(setSubjectFilter)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All subjects</option>
          {subjects.map((s) => (
            <option key={s.subject_id} value={s.subject_id}>
              {s.subject_code} — {s.subject_name}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading results...</p>
        ) : rows.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-400">No results found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-400">
                  <th className="px-5 py-3 font-medium">Student</th>
                  <th className="px-5 py-3 font-medium">Class</th>
                  <th className="px-5 py-3 font-medium">Subject</th>
                  <th className="px-5 py-3 font-medium">Assessment</th>
                  <th className="px-5 py-3 font-medium">Marks</th>
                  <th className="px-5 py-3 font-medium">Percentage</th>
                  <th className="px-5 py-3 font-medium">Remarks</th>
                  <th className="px-5 py-3 text-right font-medium"> </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.result_id} className="border-b border-slate-50 last:border-0">
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-700">
                        {r.first_name} {r.last_name}
                      </div>
                      <div className="text-xs text-slate-400">{r.registration_no}</div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {r.grade}-{r.section_name}
                    </td>
                    <td className="px-5 py-3 text-slate-600">{r.subject_name}</td>
                    <td className="px-5 py-3">
                      <div className="text-slate-700">{r.assessment_name}</div>
                      <div className="text-xs text-slate-400">
                        {r.assessment_type} · {r.assessment_date}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {r.obtained_marks}/{r.total_marks}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${pctStyle(
                          Number(r.percentage)
                        )}`}
                      >
                        {r.percentage}%
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-500">{r.remarks ?? '—'}</td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => remove(r)}
                        style={adminOnly}
                        className="rounded-lg px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
          <span>
            Page {meta.page} of {meta.totalPages || 1}
          </span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="rounded-lg border border-slate-200 px-3 py-1 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              disabled={page >= meta.totalPages}
              onClick={() => setPage(page + 1)}
              className="rounded-lg border border-slate-200 px-3 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}