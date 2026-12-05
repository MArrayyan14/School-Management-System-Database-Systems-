import { useCallback, useEffect, useState } from 'react'
import { Plus, X, ArrowUpCircle, Trash2 } from 'lucide-react'
import { enrollmentService } from '../services/enrollmentService'
import { studentService, classSectionService } from '../services/studentService'

const inputClass =
  'mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500'

// Small components are defined OUTSIDE the page so inputs keep focus while typing.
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

function SelectField({ label, value, onChange, error, placeholder, options }) {
  return (
    <Field label={label} error={error}>
      <select className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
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

function ErrorBox({ text }) {
  if (!text) return null
  return (
    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
      {text}
    </div>
  )
}

const STATUS_STYLE = {
  Active: 'bg-green-50 text-green-700',
  Completed: 'bg-slate-100 text-slate-600',
  Withdrawn: 'bg-red-50 text-red-700',
}

const CONTACT_STYLE = {
  'Not Required': 'bg-slate-100 text-slate-600',
  Pending: 'bg-orange-50 text-orange-700',
  Contacted: 'bg-blue-50 text-blue-700',
}

export default function Enrollments() {
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 })
  const [students, setStudents] = useState([])
  const [sections, setSections] = useState([])

  const [statusFilter, setStatusFilter] = useState('')
  const [sectionFilter, setSectionFilter] = useState('')
  const [contactFilter, setContactFilter] = useState('')
  const [page, setPage] = useState(1)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  // modal = { type: 'create' | 'promote' | 'status' | 'contact' | 'delete', row? }
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({})
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)

  const loadLookups = useCallback(async () => {
    try {
      const [st, se] = await Promise.all([
        studentService.list({ limit: 100, sort: 'name' }),
        classSectionService.list(),
      ])
      setStudents(st.data)
      setSections(se.data)
    } catch {
      setStudents([])
      setSections([])
    }
  }, [])

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const params = { page, limit: 10 }
      if (statusFilter) params.status = statusFilter
      if (sectionFilter) params.class_section_id = sectionFilter
      if (contactFilter) params.parent_contact_status = contactFilter
      const res = await enrollmentService.list(params)
      setRows(res.data)
      setMeta(res.meta)
    } catch (err) {
      setError(err.message || 'Failed to load enrollments')
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, sectionFilter, contactFilter])

  useEffect(() => {
    loadLookups()
  }, [loadLookups])

  useEffect(() => {
    load()
  }, [load])

  function setField(name, value) {
    setForm((f) => ({ ...f, [name]: value }))
    setFieldErrors((e) => ({ ...e, [name]: undefined }))
  }

  function openModal(type, row) {
    setModal({ type, row })
    setFieldErrors({})
    setFormError(null)
    if (type === 'create') setForm({ student_id: '', class_section_id: '', enrollment_date: '' })
    if (type === 'promote')
      setForm({
        student_id: row ? String(row.student_id) : '',
        new_class_section_id: '',
        enrollment_date: '',
      })
    if (type === 'status') setForm({ status: row.status })
    if (type === 'contact')
      setForm({
        parent_contact_status: row.parent_contact_status,
        parent_contact_date: row.parent_contact_date ?? '',
      })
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
      const { type, row } = modal

      if (type === 'create') {
        await enrollmentService.create({
          student_id: Number(form.student_id),
          class_section_id: Number(form.class_section_id),
          enrollment_date: form.enrollment_date || undefined,
        })
        setMessage('Enrollment created.')
      }

      if (type === 'promote') {
        await enrollmentService.promote({
          student_id: Number(form.student_id),
          new_class_section_id: Number(form.new_class_section_id),
          enrollment_date: form.enrollment_date || undefined,
        })
        setMessage('Student promoted. The old enrollment is now Completed.')
      }

      if (type === 'status') {
        await enrollmentService.updateStatus(row.enrollment_id, form.status)
        setMessage('Enrollment status updated.')
      }

      if (type === 'contact') {
        await enrollmentService.updateParentContact(row.enrollment_id, {
          parent_contact_status: form.parent_contact_status,
          parent_contact_date:
            form.parent_contact_status === 'Contacted' && form.parent_contact_date
              ? form.parent_contact_date
              : undefined,
        })
        setMessage('Parent contact updated.')
      }

      if (type === 'delete') {
        await enrollmentService.remove(row.enrollment_id)
        setMessage('Enrollment deleted.')
      }

      setModal(null)
      await Promise.all([load(), loadLookups()])
    } catch (err) {
      if (err.code === 'VALIDATION_ERROR' && Array.isArray(err.details)) {
        const map = {}
        err.details.forEach((d) => {
          map[d.field] = d.message
        })
        setFieldErrors(map)
      } else {
        // 422 section full, 409 already has an active enrollment, etc.
        setFormError(err.message || 'Something went wrong')
      }
    } finally {
      setSaving(false)
    }
  }

  const studentLabel = (s) =>
    `${s.registration_no} — ${s.first_name} ${s.last_name}` +
    (s.enrollment_status === 'Active' ? ` (in ${s.grade}-${s.section_name})` : '')

  const sectionLabel = (s) =>
    `${s.grade}-${s.section_name} (${s.academic_year}) — ` +
    (s.seats_available > 0 ? `${s.seats_available} seats left` : 'FULL')

  const studentOptions = students.map((s) => ({ value: String(s.student_id), label: studentLabel(s) }))
  const activeStudentOptions = students
    .filter((s) => s.enrollment_status === 'Active')
    .map((s) => ({ value: String(s.student_id), label: studentLabel(s) }))
  const sectionOptions = sections.map((s) => ({
    value: String(s.class_section_id),
    label: sectionLabel(s),
  }))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Enrollments</h1>
          <p className="mt-1 text-sm text-slate-500">
            {meta.total} enrollment{meta.total === 1 ? '' : 's'} found
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => openModal('promote')}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowUpCircle size={16} /> Promote student
          </button>
          <button
            onClick={() => openModal('create')}
            className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
          >
            <Plus size={16} /> New enrollment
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

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All statuses</option>
          <option value="Active">Active</option>
          <option value="Completed">Completed</option>
          <option value="Withdrawn">Withdrawn</option>
        </select>
        <select
          value={sectionFilter}
          onChange={(e) => {
            setSectionFilter(e.target.value)
            setPage(1)
          }}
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
          value={contactFilter}
          onChange={(e) => {
            setContactFilter(e.target.value)
            setPage(1)
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All parent-contact states</option>
          <option value="Not Required">Not Required</option>
          <option value="Pending">Pending</option>
          <option value="Contacted">Contacted</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading enrollments...</p>
        ) : rows.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-400">No enrollments found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-400">
                  <th className="px-5 py-3 font-medium">Student</th>
                  <th className="px-5 py-3 font-medium">Class</th>
                  <th className="px-5 py-3 font-medium">Enrolled on</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Parent contact</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.enrollment_id} className="border-b border-slate-50 last:border-0">
                    <td className="px-5 py-4">
                      <div className="font-medium text-slate-700">
                        {r.first_name} {r.last_name}
                      </div>
                      <div className="text-xs text-slate-400">{r.registration_no}</div>
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {r.grade}-{r.section_name}
                      <div className="text-xs text-slate-400">{r.academic_year}</div>
                    </td>
                    <td className="px-5 py-4 text-slate-600">{r.enrollment_date}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          STATUS_STYLE[r.status] ?? 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          CONTACT_STYLE[r.parent_contact_status] ?? 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {r.parent_contact_status}
                      </span>
                      {r.parent_contact_date && (
                        <div className="mt-1 text-xs text-slate-400">{r.parent_contact_date}</div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap justify-end gap-2 text-xs">
                        <button
                          onClick={() => openModal('status', r)}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-slate-600 hover:bg-slate-50"
                        >
                          Status
                        </button>
                        <button
                          onClick={() => openModal('contact', r)}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-slate-600 hover:bg-slate-50"
                        >
                          Contact
                        </button>
                        {r.status === 'Active' && (
                          <button
                            onClick={() => openModal('promote', r)}
                            className="rounded-lg border border-blue-200 px-2 py-1 text-blue-700 hover:bg-blue-50"
                          >
                            Promote
                          </button>
                        )}
                        <button
                          onClick={() => openModal('delete', r)}
                          className="rounded-lg p-1 text-red-500 hover:bg-red-50"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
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

      {/* New enrollment */}
      {modal?.type === 'create' && (
        <Modal title="New enrollment" onClose={closeModal}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <ErrorBox text={formError} />
            <SelectField
              label="Student"
              value={form.student_id}
              onChange={(v) => setField('student_id', v)}
              error={fieldErrors.student_id}
              placeholder="Select a student"
              options={studentOptions}
            />
            <SelectField
              label="Class section"
              value={form.class_section_id}
              onChange={(v) => setField('class_section_id', v)}
              error={fieldErrors.class_section_id}
              placeholder="Select a class"
              options={sectionOptions}
            />
            <Field label="Enrollment date (optional)" error={fieldErrors.enrollment_date}>
              <input
                type="date"
                className={inputClass}
                value={form.enrollment_date}
                onChange={(e) => setField('enrollment_date', e.target.value)}
              />
            </Field>
            <FormButtons onCancel={closeModal} saving={saving} submitLabel="Enroll student" />
          </form>
        </Modal>
      )}

      {/* Promote */}
      {modal?.type === 'promote' && (
        <Modal title="Promote student" onClose={closeModal}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <ErrorBox text={formError} />
            <p className="text-xs text-slate-500">
              The student's current enrollment becomes Completed and a new Active enrollment is
              created in the chosen class.
            </p>
            <SelectField
              label="Student (must have an Active enrollment)"
              value={form.student_id}
              onChange={(v) => setField('student_id', v)}
              error={fieldErrors.student_id}
              placeholder="Select a student"
              options={activeStudentOptions}
            />
            <SelectField
              label="New class section"
              value={form.new_class_section_id}
              onChange={(v) => setField('new_class_section_id', v)}
              error={fieldErrors.new_class_section_id}
              placeholder="Select a class"
              options={sectionOptions}
            />
            <Field label="Enrollment date (optional)" error={fieldErrors.enrollment_date}>
              <input
                type="date"
                className={inputClass}
                value={form.enrollment_date}
                onChange={(e) => setField('enrollment_date', e.target.value)}
              />
            </Field>
            <FormButtons onCancel={closeModal} saving={saving} submitLabel="Promote" />
          </form>
        </Modal>
      )}

      {/* Change status */}
      {modal?.type === 'status' && (
        <Modal title="Change enrollment status" onClose={closeModal}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <ErrorBox text={formError} />
            <p className="text-sm text-slate-600">
              {modal.row.first_name} {modal.row.last_name} — {modal.row.grade}-
              {modal.row.section_name}
            </p>
            <SelectField
              label="Status"
              value={form.status}
              onChange={(v) => setField('status', v)}
              error={fieldErrors.status}
              placeholder="Select status"
              options={[
                { value: 'Active', label: 'Active' },
                { value: 'Completed', label: 'Completed' },
                { value: 'Withdrawn', label: 'Withdrawn' },
              ]}
            />
            <FormButtons onCancel={closeModal} saving={saving} submitLabel="Update status" />
          </form>
        </Modal>
      )}

      {/* Parent contact */}
      {modal?.type === 'contact' && (
        <Modal title="Parent contact" onClose={closeModal}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <ErrorBox text={formError} />
            <p className="text-sm text-slate-600">
              {modal.row.first_name} {modal.row.last_name}
            </p>
            <SelectField
              label="Contact status"
              value={form.parent_contact_status}
              onChange={(v) => setField('parent_contact_status', v)}
              error={fieldErrors.parent_contact_status}
              placeholder="Select status"
              options={[
                { value: 'Not Required', label: 'Not Required' },
                { value: 'Pending', label: 'Pending' },
                { value: 'Contacted', label: 'Contacted' },
              ]}
            />
            {form.parent_contact_status === 'Contacted' && (
              <Field label="Date contacted (defaults to today)" error={fieldErrors.parent_contact_date}>
                <input
                  type="date"
                  className={inputClass}
                  value={form.parent_contact_date}
                  onChange={(e) => setField('parent_contact_date', e.target.value)}
                />
              </Field>
            )}
            <FormButtons onCancel={closeModal} saving={saving} submitLabel="Save" />
          </form>
        </Modal>
      )}

      {/* Delete */}
      {modal?.type === 'delete' && (
        <Modal title="Delete enrollment?" onClose={closeModal}>
          <form onSubmit={handleSubmit}>
            <ErrorBox text={formError} />
            <p className="text-sm text-slate-500">
              {modal.row.first_name} {modal.row.last_name} ({modal.row.grade}-
              {modal.row.section_name}) will be deleted. Enrollments with attendance or results
              cannot be deleted; use status Withdrawn instead. Only delete test enrollments.
            </p>
            <FormButtons onCancel={closeModal} saving={saving} submitLabel="Delete" danger />
          </form>
        </Modal>
      )}
    </div>
  )
}