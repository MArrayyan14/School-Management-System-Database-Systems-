import { useCallback, useEffect, useState } from 'react'
import { Plus, Search, Pencil, Trash2, X } from 'lucide-react'
import { studentService, classSectionService } from '../services/studentService'
import { useAuth } from '../context/AuthContext'

const EMPTY_FORM = {
  registration_no: '',
  first_name: '',
  last_name: '',
  date_of_birth: '',
  gender: '',
  admission_date: '',
  guardian_name: '',
  guardian_contact: '',
}

const inputClass =
  'mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500'

// These are defined OUTSIDE the Students component on purpose.
// Defining them inside makes React rebuild the inputs on every keystroke,
// which is what caused the "can't type more than one letter" bug.
function FieldWrapper({ label, required, error, children }) {
  return (
    <div>
      <label className="text-xs font-medium text-slate-600">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}

function TextField({ label, name, type = 'text', required, value, error, onChange }) {
  return (
    <FieldWrapper label={label} required={required} error={error}>
      <input
        type={type}
        className={inputClass}
        value={value}
        onChange={(e) => onChange(name, e.target.value)}
      />
    </FieldWrapper>
  )
}

export default function Students() {
  const { adminOnly } = useAuth()
  const [students, setStudents] = useState([])
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 })
  const [sections, setSections] = useState([])
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('') // debounced value actually sent to API
  const [sectionFilter, setSectionFilter] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)

  const [deleting, setDeleting] = useState(null) // student awaiting delete confirmation

  // Debounce the search box (wait 400ms after typing stops)
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(q)
      setPage(1)
    }, 400)
    return () => clearTimeout(t)
  }, [q])

  // Load class sections once for the filter dropdown
  useEffect(() => {
    classSectionService
      .list()
      .then((res) => setSections(res.data))
      .catch(() => setSections([]))
  }, [])

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const params = { page, limit: 10 }
      if (search) params.q = search
      if (sectionFilter) params.class_section_id = sectionFilter
      const res = await studentService.list(params)
      setStudents(res.data)
      setMeta(res.meta)
    } catch (err) {
      setError(err.message || 'Failed to load students')
    } finally {
      setLoading(false)
    }
  }, [page, search, sectionFilter])

  useEffect(() => {
    load()
  }, [load])

  function openCreate() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setFormError(null)
    setFormOpen(true)
  }

  function openEdit(s) {
    setEditingId(s.student_id)
    setForm({
      registration_no: s.registration_no ?? '',
      first_name: s.first_name ?? '',
      last_name: s.last_name ?? '',
      date_of_birth: s.date_of_birth ?? '',
      gender: s.gender ?? '',
      admission_date: s.admission_date ?? '',
      guardian_name: s.guardian_name ?? '',
      guardian_contact: s.guardian_contact ?? '',
    })
    setFieldErrors({})
    setFormError(null)
    setFormOpen(true)
  }

  function setField(name, value) {
    setForm((f) => ({ ...f, [name]: value }))
    setFieldErrors((e) => ({ ...e, [name]: undefined }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setFieldErrors({})
    setFormError(null)

    // Optional fields: send null when empty
    const body = {
      ...form,
      date_of_birth: form.date_of_birth || null,
      gender: form.gender || null,
      admission_date: form.admission_date || null,
    }

    try {
      if (editingId) {
        await studentService.update(editingId, body)
        setMessage('Student updated successfully.')
      } else {
        await studentService.create(body)
        setMessage('Student created successfully.')
      }
      setFormOpen(false)
      await load()
    } catch (err) {
      // VALIDATION_ERROR -> details = [{ field, message }]
      if (err.code === 'VALIDATION_ERROR' && Array.isArray(err.details)) {
        const map = {}
        err.details.forEach((d) => {
          map[d.field] = d.message
        })
        setFieldErrors(map)
      } else {
        // DUPLICATE (registration no. already used), etc.
        setFormError(err.message || 'Something went wrong')
      }
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    try {
      await studentService.remove(deleting.student_id)
      setMessage('Student deleted.')
      setDeleting(null)
      // If we deleted the last row on this page, go back one page
      if (students.length === 1 && page > 1) setPage(page - 1)
      else await load()
    } catch (err) {
      // IN_USE -> student has enrollments
      setError(err.message || 'Could not delete student')
      setDeleting(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Students</h1>
          <p className="mt-1 text-sm text-slate-500">
            {meta.total} student{meta.total === 1 ? '' : 's'} found
          </p>
        </div>
        <button
          onClick={openCreate}
          style={adminOnly}
          className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          <Plus size={16} /> Add student
        </button>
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
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name or registration no."
            className="w-72 rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
          />
        </div>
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
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading students...</p>
        ) : students.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-400">
            No students match your search.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-400">
                  <th className="px-5 py-3 font-medium">Reg. No.</th>
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Class</th>
                  <th className="px-5 py-3 font-medium">Guardian</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr
                    key={s.student_id}
                    className="border-b border-slate-50 last:border-0"
                  >
                    <td className="px-5 py-4 font-medium text-slate-700">
                      {s.registration_no}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {s.first_name} {s.last_name}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {s.grade ? `${s.grade}-${s.section_name}` : '—'}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {s.guardian_name}
                      <div className="text-xs text-slate-400">
                        {s.guardian_contact}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          s.enrollment_status === 'Active'
                            ? 'bg-green-50 text-green-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {s.enrollment_status ?? 'Not enrolled'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2" style={adminOnly}>
                        <button
                          onClick={() => openEdit(s)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => setDeleting(s)}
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

        {/* Pagination */}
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

      {/* Create / edit modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleSubmit}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800">
                {editingId ? 'Edit student' : 'Add student'}
              </h2>
              <button type="button" onClick={() => setFormOpen(false)}>
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField label="Registration no." name="registration_no" required
                value={form.registration_no} error={fieldErrors.registration_no} onChange={setField} />
              <TextField label="Admission date" name="admission_date" type="date"
                value={form.admission_date} error={fieldErrors.admission_date} onChange={setField} />
              <TextField label="First name" name="first_name" required
                value={form.first_name} error={fieldErrors.first_name} onChange={setField} />
              <TextField label="Last name" name="last_name" required
                value={form.last_name} error={fieldErrors.last_name} onChange={setField} />
              <TextField label="Date of birth" name="date_of_birth" type="date"
                value={form.date_of_birth} error={fieldErrors.date_of_birth} onChange={setField} />

              <FieldWrapper label="Gender" error={fieldErrors.gender}>
                <select
                  className={inputClass}
                  value={form.gender}
                  onChange={(e) => setField('gender', e.target.value)}
                >
                  <option value="">Not specified</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </FieldWrapper>

              <TextField label="Guardian name" name="guardian_name" required
                value={form.guardian_name} error={fieldErrors.guardian_name} onChange={setField} />
              <TextField label="Guardian contact" name="guardian_contact" required
                value={form.guardian_contact} error={fieldErrors.guardian_contact} onChange={setField} />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Create student'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete confirmation */}
      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-800">Delete student?</h2>
            <p className="mt-2 text-sm text-slate-500">
              {deleting.first_name} {deleting.last_name} ({deleting.registration_no})
              will be permanently deleted. Students with enrollments cannot be deleted.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setDeleting(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}