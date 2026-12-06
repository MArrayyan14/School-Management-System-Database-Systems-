import { useCallback, useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { classSectionService } from '../services/studentService'
import {
  attendanceService,
  teacherService,
  schoolDayService,
} from '../services/attendanceService'

const inputClass =
  'mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500'

// Local date as YYYY-MM-DD (avoids the timezone shift that toISOString causes)
function todayLocal() {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

const STATUS_STYLE = {
  Present: 'bg-green-50 text-green-700',
  Absent: 'bg-red-50 text-red-700',
  Late: 'bg-orange-50 text-orange-700',
}

const ACTIVE_BUTTON = {
  Present: 'bg-green-600 text-white border-green-600',
  Absent: 'bg-red-600 text-white border-red-600',
  Late: 'bg-orange-500 text-white border-orange-500',
}

// Components are defined OUTSIDE the page so inputs keep focus while typing.
function Banner({ kind, text, onClose }) {
  if (!text) return null
  const style =
    kind === 'error'
      ? 'border-red-200 bg-red-50 text-red-700'
      : 'border-green-200 bg-green-50 text-green-700'
  return (
    <div className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${style}`}>
      {text}
      <button onClick={onClose}>
        <X size={16} />
      </button>
    </div>
  )
}

function StatusButtons({ value, onChange }) {
  return (
    <div className="flex gap-1">
      {['Present', 'Absent', 'Late'].map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          className={`rounded-lg border px-3 py-1 text-xs font-medium ${
            value === s
              ? ACTIVE_BUTTON[s]
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          {s}
        </button>
      ))}
    </div>
  )
}

function MarkAttendance({ sections, teachers }) {
  const { user, isTeacher, adminOnly } = useAuth()
  const [sectionId, setSectionId] = useState('')
  const [teacherId, setTeacherId] = useState(user?.teacher_id ? String(user.teacher_id) : '')
  const [date, setDate] = useState(todayLocal())
  const [roster, setRoster] = useState(null)
  const [records, setRecords] = useState({}) // { [enrollment_id]: { status, remarks } }
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  function resetRoster() {
    setRoster(null)
    setRecords({})
  }

  const loadRoster = useCallback(async () => {
    if (!sectionId || !date) return
    try {
      setLoading(true)
      setError(null)
      const res = await attendanceService.roster({ class_section_id: sectionId, date })
      const data = res.data
      setRoster(data)
      const initial = {}
      data.students.forEach((s) => {
        initial[s.enrollment_id] = { status: s.status ?? '', remarks: s.remarks ?? '' }
      })
      setRecords(initial)
    } catch (err) {
      setRoster(null)
      setError(err.message || 'Failed to load the class roster')
    } finally {
      setLoading(false)
    }
  }, [sectionId, date])

  function setStatus(enrollmentId, status) {
    setRecords((r) => ({ ...r, [enrollmentId]: { ...r[enrollmentId], status } }))
  }

  function setRemarks(enrollmentId, remarks) {
    setRecords((r) => ({ ...r, [enrollmentId]: { ...r[enrollmentId], remarks } }))
  }

  function markAllPresent() {
    setRecords((r) => {
      const next = {}
      Object.keys(r).forEach((id) => {
        next[id] = { ...r[id], status: 'Present' }
      })
      return next
    })
  }

  async function addToCalendar() {
    try {
      setError(null)
      await schoolDayService.create({
        academic_year: roster.class_section.academic_year,
        school_date: date,
        is_instructional: true,
      })
      setMessage('Date added to the school calendar as an instructional day.')
      await loadRoster()
    } catch (err) {
      setError(err.message || 'Could not add the date to the calendar')
    }
  }

  async function save() {
    const list = Object.entries(records)
      .filter(([, v]) => v.status)
      .map(([id, v]) => ({
        enrollment_id: Number(id),
        status: v.status,
        remarks: v.remarks ? v.remarks : undefined,
      }))

    try {
      setSaving(true)
      setError(null)
      const res = await attendanceService.saveBulk({
        class_section_id: Number(sectionId),
        attendance_date: date,
        marked_by_teacher_id: Number(teacherId),
        records: list,
      })
      const r = res.data
      setMessage(`Attendance saved: ${r.inserted} new, ${r.updated} updated.`)
      await loadRoster()
    } catch (err) {
      let text = err.message || 'Could not save attendance'
      if (err.details?.enrollment_id) text += ` (enrollment ${err.details.enrollment_id})`
      setError(text)
    } finally {
      setSaving(false)
    }
  }

  const counts = { Present: 0, Absent: 0, Late: 0, Unmarked: 0 }
  Object.values(records).forEach((v) => {
    if (v.status) counts[v.status] += 1
    else counts.Unmarked += 1
  })
  const markedCount = counts.Present + counts.Absent + counts.Late
  const canSave = roster?.can_mark && teacherId && markedCount > 0 && !saving

  return (
    <div className="space-y-5">
      <Banner kind="success" text={message} onClose={() => setMessage(null)} />
      <Banner kind="error" text={error} onClose={() => setError(null)} />

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-4">
        <div>
          <label className="text-xs font-medium text-slate-600">Class section</label>
          <select
            className={inputClass}
            value={sectionId}
            onChange={(e) => {
              setSectionId(e.target.value)
              resetRoster()
            }}
          >
            <option value="">Select a class</option>
            {sections.map((s) => (
              <option key={s.class_section_id} value={s.class_section_id}>
                {s.grade}-{s.section_name} ({s.academic_year})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-medium text-slate-600">Date</label>
          <input
            type="date"
            className={inputClass}
            value={date}
            onChange={(e) => {
              setDate(e.target.value)
              resetRoster()
            }}
          />
        </div>

        <div>
          <label className="text-xs font-medium text-slate-600">Marked by (teacher)</label>
          <select
            className={inputClass}
            value={teacherId}
            onChange={(e) => setTeacherId(e.target.value)}
            disabled={isTeacher}
          >
            <option value="">Select a teacher</option>
            {teachers.map((t) => (
              <option key={t.teacher_id} value={t.teacher_id}>
                {t.first_name} {t.last_name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <button
            onClick={loadRoster}
            disabled={!sectionId || !date || loading}
            className="w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Load roster'}
          </button>
        </div>
      </div>

      {roster && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          {/* Day status */}
          {roster.school_day === null && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-orange-100 bg-orange-50 px-5 py-3 text-sm text-orange-800">
              <span>This date is not in the school calendar, so attendance cannot be marked.</span>
              <button
                onClick={addToCalendar}
                style={adminOnly}
                className="rounded-lg border border-orange-300 bg-white px-3 py-1 text-xs font-medium text-orange-800 hover:bg-orange-100"
              >
                Add as instructional day
              </button>
            </div>
          )}
          {roster.school_day && !roster.school_day.is_instructional && (
            <div className="border-b border-orange-100 bg-orange-50 px-5 py-3 text-sm text-orange-800">
              This is a non-instructional day
              {roster.school_day.description ? ` (${roster.school_day.description})` : ''}.
              Attendance cannot be marked.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-800">
                {roster.class_section.grade}-{roster.class_section.section_name} ·{' '}
                {roster.date}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Present {counts.Present} · Absent {counts.Absent} · Late {counts.Late} ·
                Unmarked {counts.Unmarked}
              </p>
            </div>
            <button
              onClick={markAllPresent}
              disabled={!roster.can_mark}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Mark all present
            </button>
          </div>

          {roster.students.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-400">
              No active students in this class.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-y border-slate-100 text-xs text-slate-400">
                    <th className="px-5 py-3 font-medium">Student</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {roster.students.map((s) => (
                    <tr key={s.enrollment_id} className="border-b border-slate-50 last:border-0">
                      <td className="px-5 py-3">
                        <div className="font-medium text-slate-700">
                          {s.first_name} {s.last_name}
                        </div>
                        <div className="text-xs text-slate-400">{s.registration_no}</div>
                      </td>
                      <td className="px-5 py-3">
                        {roster.can_mark ? (
                          <StatusButtons
                            value={records[s.enrollment_id]?.status}
                            onChange={(v) => setStatus(s.enrollment_id, v)}
                          />
                        ) : (
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${
                              STATUS_STYLE[s.status] ?? 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {s.status ?? 'Not marked'}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <input
                          className="w-full min-w-[160px] rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-blue-500 disabled:bg-slate-50"
                          placeholder="Optional"
                          disabled={!roster.can_mark}
                          value={records[s.enrollment_id]?.remarks ?? ''}
                          onChange={(e) => setRemarks(s.enrollment_id, e.target.value)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
            <p className="text-xs text-slate-500">
              Only students with a status are saved. Saving again updates existing entries.
            </p>
            <button
              onClick={save}
              disabled={!canSave}
              className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save attendance'}
            </button>
          </div>
          {roster.can_mark && !teacherId && (
            <p className="px-5 pb-4 text-xs text-orange-600">Select a teacher to enable saving.</p>
          )}
        </div>
      )}
    </div>
  )
}

function History({ sections }) {
  const { adminOnly } = useAuth()
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 })
  const [sectionId, setSectionId] = useState('')
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const params = { page, limit: 15 }
      if (sectionId) params.class_section_id = sectionId
      if (status) params.status = status
      if (from) params.from = from
      if (to) params.to = to
      const res = await attendanceService.history(params)
      setRows(res.data)
      setMeta(res.meta)
    } catch (err) {
      setError(err.message || 'Failed to load attendance history')
    } finally {
      setLoading(false)
    }
  }, [page, sectionId, status, from, to])

  useEffect(() => {
    load()
  }, [load])

  async function remove(row) {
    const ok = window.confirm(
      `Delete the attendance entry for ${row.first_name} ${row.last_name} on ${row.attendance_date}?`
    )
    if (!ok) return
    try {
      await attendanceService.remove(row.attendance_id)
      setMessage('Attendance entry deleted.')
      await load()
    } catch (err) {
      setError(err.message || 'Could not delete the entry')
    }
  }

  function filterChange(setter) {
    return (e) => {
      setter(e.target.value)
      setPage(1)
    }
  }

  return (
    <div className="space-y-5">
      <Banner kind="success" text={message} onClose={() => setMessage(null)} />
      <Banner kind="error" text={error} onClose={() => setError(null)} />

      <div className="flex flex-wrap gap-3">
        <select
          value={sectionId}
          onChange={filterChange(setSectionId)}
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
          value={status}
          onChange={filterChange(setStatus)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All statuses</option>
          <option value="Present">Present</option>
          <option value="Absent">Absent</option>
          <option value="Late">Late</option>
        </select>
        <div className="flex items-center gap-2 text-sm text-slate-500">
          From
          <input
            type="date"
            value={from}
            onChange={filterChange(setFrom)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
          />
          To
          <input
            type="date"
            value={to}
            onChange={filterChange(setTo)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading attendance history...</p>
        ) : rows.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-400">No attendance records found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-400">
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Student</th>
                  <th className="px-5 py-3 font-medium">Class</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Marked by</th>
                  <th className="px-5 py-3 font-medium">Remarks</th>
                  <th className="px-5 py-3 text-right font-medium"> </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.attendance_id} className="border-b border-slate-50 last:border-0">
                    <td className="px-5 py-3 text-slate-600">{r.attendance_date}</td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-700">
                        {r.first_name} {r.last_name}
                      </div>
                      <div className="text-xs text-slate-400">{r.registration_no}</div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {r.grade}-{r.section_name}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          STATUS_STYLE[r.status] ?? 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{r.marked_by ?? '—'}</td>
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
            Page {meta.page} of {meta.totalPages || 1} · {meta.total} record
            {meta.total === 1 ? '' : 's'}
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

export default function Attendance() {
  const { isDeptHead, writerOnly } = useAuth()
  const [tab, setTab] = useState(isDeptHead ? 'history' : 'mark')
  const [sections, setSections] = useState([])
  const [teachers, setTeachers] = useState([])
  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    Promise.all([classSectionService.list(), teacherService.list()])
      .then(([se, te]) => {
        setSections(se.data)
        setTeachers(te.data)
      })
      .catch((err) => setLoadError(err.message || 'Failed to load classes and teachers'))
  }, [])

  const tabClass = (name) =>
    `border-b-2 px-4 py-2 text-sm font-medium ${
      tab === name
        ? 'border-blue-700 text-blue-700'
        : 'border-transparent text-slate-500 hover:text-slate-700'
    }`

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Attendance</h1>
        <p className="mt-1 text-sm text-slate-500">
          Mark daily attendance for a class and review past records.
        </p>
      </div>

      {loadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </div>
      )}

      <div className="flex gap-2 border-b border-slate-200">
        <button className={tabClass('mark')} onClick={() => setTab('mark')} style={writerOnly}>
          Mark attendance
        </button>
        <button className={tabClass('history')} onClick={() => setTab('history')}>
          History
        </button>
      </div>

      {tab === 'mark' ? (
        <MarkAttendance sections={sections} teachers={teachers} />
      ) : (
        <History sections={sections} />
      )}
    </div>
  )
}