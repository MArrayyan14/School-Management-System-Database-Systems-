import { useCallback, useEffect, useState } from 'react'
import { Plus, X, CalendarRange, Pencil, Trash2 } from 'lucide-react'
import { calendarService } from '../services/calendarService'

const inputClass =
  'mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500'

// Components are defined OUTSIDE the page so inputs keep focus while typing.
function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
          <button type="button" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Field({ label, error, children }) {
  return (
    <div>
      <label className="text-xs font-medium text-slate-600">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}

function ErrorBox({ text }) {
  if (!text) return null
  return (
    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
      {text}
    </div>
  )
}

function FormButtons({ onCancel, saving, submitLabel, danger }) {
  return (
    <div className="mt-6 flex justify-end gap-3">
      <button
        type="button"
        onClick={onCancel}
        className="rounded-lg border border-slate-200 px-4 py-2 text-sm"
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={saving}
        className={`rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-60 ${
          danger ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-700 hover:bg-blue-800'
        }`}
      >
        {saving ? 'Saving...' : submitLabel}
      </button>
    </div>
  )
}

// 'YYYY-MM-DD' -> 'Mon' (parsed as a local date, so no timezone shift)
function weekday(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short' })
}

function monthLabel(ym) {
  const [y, m] = ym.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

export default function SchoolCalendar() {
  const [years, setYears] = useState([])
  const [year, setYear] = useState('')
  const [days, setDays] = useState([])
  const [monthFilter, setMonthFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  // modal = { type: 'add' | 'generate' | 'edit' | 'delete', day? }
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({})
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)

  // Load academic years once
  useEffect(() => {
    calendarService
      .years()
      .then((res) => {
        setYears(res.data.years ?? [])
        setYear(res.data.current ?? res.data.years?.[0] ?? '')
      })
      .catch((err) => {
        setError(err.message || 'Failed to load academic years')
        setLoading(false)
      })
  }, [])

  const load = useCallback(async () => {
    if (!year) return
    try {
      setLoading(true)
      setError(null)
      const res = await calendarService.list({ academic_year: year })
      setDays(res.data)
    } catch (err) {
      setError(err.message || 'Failed to load the school calendar')
    } finally {
      setLoading(false)
    }
  }, [year])

  useEffect(() => {
    load()
  }, [load])

  function setField(name, value) {
    setForm((f) => ({ ...f, [name]: value }))
    setFieldErrors((e) => ({ ...e, [name]: undefined }))
  }

  function openModal(type, day) {
    setModal({ type, day })
    setFieldErrors({})
    setFormError(null)
    if (type === 'add') setForm({ school_date: '', is_instructional: true, description: '' })
    if (type === 'generate') setForm({ start_date: '', end_date: '', holidays: '' })
    if (type === 'edit')
      setForm({ is_instructional: day.is_instructional, description: day.description ?? '' })
    if (type === 'delete') setForm({})
  }

  function closeModal() {
    setModal(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setFieldErrors({})
    setFormError(null)

    try {
      const { type, day } = modal

      if (type === 'add') {
        await calendarService.create({
          academic_year: year,
          school_date: form.school_date,
          is_instructional: form.is_instructional,
          description: form.description || undefined,
        })
        setMessage('School day added.')
      }

      if (type === 'generate') {
        // Holidays: dates separated by commas, spaces or new lines
        const holidays = form.holidays
          .split(/[\s,]+/)
          .map((h) => h.trim())
          .filter(Boolean)
        const res = await calendarService.generate({
          academic_year: year,
          start_date: form.start_date,
          end_date: form.end_date,
          holidays: holidays.length ? holidays : undefined,
        })
        const r = res.data
        setMessage(
          `Calendar generated: ${r.created} days created, ${r.skipped_existing} already existed.`
        )
      }

      if (type === 'edit') {
        await calendarService.update(day.school_day_id, {
          is_instructional: form.is_instructional,
          description: form.description || null,
        })
        setMessage('School day updated.')
      }

      if (type === 'delete') {
        await calendarService.remove(day.school_day_id)
        setMessage('School day deleted.')
      }

      setModal(null)
      await load()
    } catch (err) {
      if (err.code === 'VALIDATION_ERROR' && Array.isArray(err.details)) {
        const map = {}
        err.details.forEach((d) => {
          map[d.field] = d.message
        })
        setFieldErrors(map)
      } else {
        // 409: day already exists / day has attendance, etc.
        setFormError(err.message || 'Something went wrong')
      }
    } finally {
      setSaving(false)
    }
  }

  const months = [...new Set(days.map((d) => d.school_date.slice(0, 7)))].sort()
  const visible = days
    .filter((d) => !monthFilter || d.school_date.startsWith(monthFilter))
    .filter(
      (d) =>
        !typeFilter ||
        (typeFilter === 'instructional' ? d.is_instructional : !d.is_instructional)
    )
  const instructionalCount = days.filter((d) => d.is_instructional).length

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">School Calendar</h1>
          <p className="mt-1 text-sm text-slate-500">
            Attendance can only be marked on instructional days in this calendar.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => openModal('generate')}
            disabled={!year}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <CalendarRange size={16} /> Generate range
          </button>
          <button
            onClick={() => openModal('add')}
            disabled={!year}
            className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
          >
            <Plus size={16} /> Add day
          </button>
        </div>
      </div>

      {message && (
        <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {message}
          <button onClick={() => setMessage(null)}>
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button onClick={() => setError(null)}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Filters + summary */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={year}
          onChange={(e) => {
            setYear(e.target.value)
            setMonthFilter('')
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          {years.map((y) => (
            <option key={y} value={y}>
              Academic year {y}
            </option>
          ))}
        </select>
        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All months</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {monthLabel(m)}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All day types</option>
          <option value="instructional">Instructional</option>
          <option value="non">Non-instructional</option>
        </select>
        <span className="text-sm text-slate-500">
          {days.length} days · {instructionalCount} instructional ·{' '}
          {days.length - instructionalCount} non-instructional
        </span>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading calendar...</p>
        ) : visible.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-400">
            No school days found for this selection.
          </p>
        ) : (
          <div className="max-h-[60vh] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-slate-100 text-xs text-slate-400">
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Day</th>
                  <th className="px-5 py-3 font-medium">Type</th>
                  <th className="px-5 py-3 font-medium">Description</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((d) => (
                  <tr key={d.school_day_id} className="border-b border-slate-50 last:border-0">
                    <td className="px-5 py-3 font-medium text-slate-700">{d.school_date}</td>
                    <td className="px-5 py-3 text-slate-600">{weekday(d.school_date)}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          d.is_instructional
                            ? 'bg-green-50 text-green-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {d.is_instructional ? 'Instructional' : 'Non-instructional'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-500">{d.description ?? '—'}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openModal('edit', d)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => openModal('delete', d)}
                          className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add day */}
      {modal?.type === 'add' && (
        <Modal title={`Add school day (${year})`} onClose={closeModal}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <ErrorBox text={formError} />
            <Field label="Date" error={fieldErrors.school_date}>
              <input
                type="date"
                className={inputClass}
                value={form.school_date}
                onChange={(e) => setField('school_date', e.target.value)}
              />
            </Field>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.is_instructional}
                onChange={(e) => setField('is_instructional', e.target.checked)}
              />
              Instructional day (attendance can be marked)
            </label>
            <Field label="Description (optional)" error={fieldErrors.description}>
              <input
                className={inputClass}
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                placeholder="e.g. Winter break"
              />
            </Field>
            <FormButtons onCancel={closeModal} saving={saving} submitLabel="Add day" />
          </form>
        </Modal>
      )}

      {/* Generate range */}
      {modal?.type === 'generate' && (
        <Modal title={`Generate calendar (${year})`} onClose={closeModal}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <ErrorBox text={formError} />
            <p className="text-xs text-slate-500">
              Monday to Friday become instructional days. Weekends and the holidays you list are
              added as non-instructional. Dates that already exist are skipped (maximum 400 days).
            </p>
            <Field label="Start date" error={fieldErrors.start_date}>
              <input
                type="date"
                className={inputClass}
                value={form.start_date}
                onChange={(e) => setField('start_date', e.target.value)}
              />
            </Field>
            <Field label="End date" error={fieldErrors.end_date}>
              <input
                type="date"
                className={inputClass}
                value={form.end_date}
                onChange={(e) => setField('end_date', e.target.value)}
              />
            </Field>
            <Field
              label="Holidays (optional, YYYY-MM-DD separated by commas or new lines)"
              error={fieldErrors.holidays}
            >
              <textarea
                rows={3}
                className={inputClass}
                value={form.holidays}
                onChange={(e) => setField('holidays', e.target.value)}
                placeholder="2026-12-25"
              />
            </Field>
            <FormButtons onCancel={closeModal} saving={saving} submitLabel="Generate" />
          </form>
        </Modal>
      )}

      {/* Edit day */}
      {modal?.type === 'edit' && (
        <Modal title={`Edit ${modal.day.school_date}`} onClose={closeModal}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <ErrorBox text={formError} />
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.is_instructional}
                onChange={(e) => setField('is_instructional', e.target.checked)}
              />
              Instructional day
            </label>
            <Field label="Description" error={fieldErrors.description}>
              <input
                className={inputClass}
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
              />
            </Field>
            <FormButtons onCancel={closeModal} saving={saving} submitLabel="Save changes" />
          </form>
        </Modal>
      )}

      {/* Delete day */}
      {modal?.type === 'delete' && (
        <Modal title="Delete school day?" onClose={closeModal}>
          <form onSubmit={handleSubmit}>
            <ErrorBox text={formError} />
            <p className="text-sm text-slate-500">
              {modal.day.school_date} will be removed from the calendar. A day that already has
              attendance records cannot be deleted. Delete those records first.
            </p>
            <FormButtons onCancel={closeModal} saving={saving} submitLabel="Delete" danger />
          </form>
        </Modal>
      )}
    </div>
  )
}