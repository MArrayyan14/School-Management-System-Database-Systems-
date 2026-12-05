import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { assessmentService, resultService } from '../services/assessmentService'
import { Banner } from '../components/common/Ui'

export default function MarkSheet() {
  const { id } = useParams()
  const [assessment, setAssessment] = useState(null)
  const [students, setStudents] = useState([])
  const [marks, setMarks] = useState({}) // { [enrollment_id]: { obtained, remarks } }
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await assessmentService.markSheet(id)
      setAssessment(res.data.assessment)
      setStudents(res.data.students)
      const initial = {}
      res.data.students.forEach((s) => {
        initial[s.enrollment_id] = {
          obtained: s.obtained_marks === null || s.obtained_marks === undefined ? '' : String(s.obtained_marks),
          remarks: s.remarks ?? '',
        }
      })
      setMarks(initial)
    } catch (err) {
      setError(err.message || 'Failed to load the mark sheet')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  function setObtained(enrollmentId, value) {
    setMarks((m) => ({ ...m, [enrollmentId]: { ...m[enrollmentId], obtained: value } }))
  }

  function setRemarks(enrollmentId, value) {
    setMarks((m) => ({ ...m, [enrollmentId]: { ...m[enrollmentId], remarks: value } }))
  }

  async function save() {
    const results = students
      .filter((s) => marks[s.enrollment_id]?.obtained !== '')
      .map((s) => ({
        enrollment_id: s.enrollment_id,
        obtained_marks: Number(marks[s.enrollment_id].obtained),
        remarks: marks[s.enrollment_id].remarks || undefined,
      }))

    try {
      setSaving(true)
      setError(null)
      const res = await resultService.saveBulk({
        assessment_id: Number(id),
        results,
      })
      setMessage(`Saved ${res.data.saved} result${res.data.saved === 1 ? '' : 's'}.`)
      await load()
    } catch (err) {
      // 422: marks exceed total, enrollment not in this class, etc. (raised by DB triggers)
      let text = err.message || 'Could not save the marks'
      if (err.details?.enrollment_id) text += ` (enrollment ${err.details.enrollment_id})`
      setError(text)
    } finally {
      setSaving(false)
    }
  }

  const total = assessment?.total_marks
  const entered = Object.values(marks).filter((m) => m.obtained !== '')
  const average =
    entered.length > 0 && total
      ? (entered.reduce((sum, m) => sum + Number(m.obtained), 0) / entered.length / total) * 100
      : null

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/assessments"
          className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft size={16} /> Back to assessments
        </Link>
        <h1 className="text-2xl font-bold text-slate-800">
          {assessment ? assessment.assessment_name : 'Mark sheet'}
        </h1>
        {assessment && (
          <p className="mt-1 text-sm text-slate-500">
            {assessment.subject_name} · {assessment.grade}-{assessment.section_name} ·{' '}
            {assessment.assessment_type} · {assessment.assessment_date} · Total marks {total}
          </p>
        )}
      </div>

      <Banner kind="success" text={message} onClose={() => setMessage(null)} />
      <Banner kind="error" text={error} onClose={() => setError(null)} />

      {loading ? (
        <p className="text-sm text-slate-500">Loading mark sheet...</p>
      ) : (
        assessment && (
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <p className="text-sm text-slate-600">
                {entered.length} of {students.length} entered
                {average !== null && ` · class average ${average.toFixed(1)}%`}
              </p>
            </div>

            {students.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-400">
                No active students in this class.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-y border-slate-100 text-xs text-slate-400">
                      <th className="px-5 py-3 font-medium">Student</th>
                      <th className="px-5 py-3 font-medium">Marks (out of {total})</th>
                      <th className="px-5 py-3 font-medium">Percentage</th>
                      <th className="px-5 py-3 font-medium">Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => {
                      const m = marks[s.enrollment_id] ?? { obtained: '', remarks: '' }
                      const over = m.obtained !== '' && Number(m.obtained) > total
                      const pct =
                        m.obtained !== '' && total
                          ? ((Number(m.obtained) / total) * 100).toFixed(1)
                          : null
                      return (
                        <tr key={s.enrollment_id} className="border-b border-slate-50 last:border-0">
                          <td className="px-5 py-3">
                            <div className="font-medium text-slate-700">
                              {s.first_name} {s.last_name}
                            </div>
                            <div className="text-xs text-slate-400">{s.registration_no}</div>
                          </td>
                          <td className="px-5 py-3">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={m.obtained}
                              onChange={(e) => setObtained(s.enrollment_id, e.target.value)}
                              className={`w-28 rounded-lg border px-3 py-1.5 text-sm outline-none focus:border-blue-500 ${
                                over ? 'border-red-400 bg-red-50' : 'border-slate-200'
                              }`}
                            />
                            {over && (
                              <p className="mt-1 text-xs text-red-600">Exceeds total marks</p>
                            )}
                          </td>
                          <td className="px-5 py-3 text-slate-600">
                            {pct !== null ? `${pct}%` : '—'}
                          </td>
                          <td className="px-5 py-3">
                            <input
                              value={m.remarks}
                              onChange={(e) => setRemarks(s.enrollment_id, e.target.value)}
                              placeholder="Optional"
                              className="w-full min-w-[160px] rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-blue-500"
                            />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
              <p className="text-xs text-slate-500">
                Only rows with marks are saved. Saving again updates existing results.
              </p>
              <button
                onClick={save}
                disabled={saving || entered.length === 0}
                className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save marks'}
              </button>
            </div>
          </div>
        )
      )}
    </div>
  )
}