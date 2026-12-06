import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { assessmentService, subjectService } from '../services/assessmentService'
import { classSectionService } from '../services/studentService'
import { teacherService } from '../services/attendanceService'
import {
  Modal,
  Field,
  SelectField,
  ErrorBox,
  Banner,
  FormButtons,
  inputClass,
} from '../components/common/Ui'
import { useAuth } from '../context/AuthContext'

const TYPES = ['Quiz', 'Assignment', 'Midterm', 'Final', 'Project']

const EMPTY_FORM = {
  class_section_id: '',
  subject_id: '',
  teacher_id: '',
  assessment_name: '',
  assessment_type: '',
  assessment_date: '',
  total_marks: '',
}

export default function Assessments() {
  const { adminOnly, writerOnly } = useAuth()
  const [rows, setRows] = useState([])
  const [sections, setSections] = useState([])
  const [subjects, setSubjects] = useState([])
  const [teachers, setTeachers] = useState([])

  const [sectionFilter, setSectionFilter] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  // modal = { type: 'create' | 'edit' | 'delete', row? }
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([classSectionService.list(), subjectService.list(), teacherService.list()])
      .then(([se, su, te]) => {
        setSections(se.data)
        setSubjects(su.data)
        setTeachers(te.data)
      })
      .catch((err) => setError(err.message || 'Failed to load dropdown data'))
  }, [])

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const params = {}
      if (sectionFilter) params.class_section_id = sectionFilter
      if (subjectFilter) params.subject_id = subjectFilter
      if (typeFilter) params.assessment_type = typeFilter
      const res = await assessmentService.list(params)
      setRows(res.data)
    } catch (err) {
      setError(err.message || 'Failed to load assessments')
    } finally {
      setLoading(false)
    }
  }, [sectionFilter, subjectFilter, typeFilter])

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
    if (type === 'create') setForm(EMPTY_FORM)
    if (type === 'edit')
      setForm({
        class_section_id: String(row.class_section_id),
        subject_id: String(row.subject_id),
        teacher_id: String(row.teacher_id),
        assessment_name: row.assessment_name ?? '',
        assessment_type: row.assessment_type ?? '',
        assessment_date: row.assessment_date ?? '',
        total_marks: String(row.total_marks ?? ''),
      })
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

      if (type === 'delete') {
        await assessmentService.remove(row.assessment_id)
        setMessage('Assessment deleted.')
      } else {
        const body = {
          class_section_id: Number(form.class_section_id),
          subject_id: Number(form.subject_id),
          teacher_id: Number(form.teacher_id),
          assessment_name: form.assessment_name,
          assessment_type: form.assessment_type,
          assessment_date: form.assessment_date,
          total_marks: Number(form.total_marks),
        }
        if (type === 'create') {
          await assessmentService.create(body)
          setMessage('Assessment created.')
        } else {
          await assessmentService.update(row.assessment_id, body)
          setMessage('Assessment updated.')
        }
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
        // 409: assessment already has results, etc.
        setFormError(err.message || 'Something went wrong')
      }
    } finally {
      setSaving(false)
    }
  }

  const sectionOptions = sections.map((s) => ({
    value: String(s.class_section_id),
    label: `${s.grade}-${s.section_name} (${s.academic_year})`,
  }))
  const subjectOptions = subjects.map((s) => ({
    value: String(s.subject_id),
    label: `${s.subject_code} — ${s.subject_name}`,
  }))
  const teacherOptions = teachers.map((t) => ({
    value: String(t.teacher_id),
    label: `${t.first_name} ${t.last_name}`,
  }))
  const typeOptions = TYPES.map((t) => ({ value: t, label: t }))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Assessments</h1>
          <p className="mt-1 text-sm text-slate-500">
            {rows.length} assessment{rows.length === 1 ? '' : 's'} found
          </p>
        </div>
        <button
          onClick={() => openModal('create')}
          style={adminOnly}
          className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          <Plus size={16} /> New assessment
        </button>
      </div>

      <Banner kind="success" text={message} onClose={() => setMessage(null)} />
      <Banner kind="error" text={error} onClose={() => setError(null)} />

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          value={sectionFilter}
          onChange={(e) => setSectionFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All classes</option>
          {sectionOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All subjects</option>
          {subjectOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All types</option>
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading assessments...</p>
        ) : rows.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-400">No assessments found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-400">
                  <th className="px-5 py-3 font-medium">Assessment</th>
                  <th className="px-5 py-3 font-medium">Class</th>
                  <th className="px-5 py-3 font-medium">Subject</th>
                  <th className="px-5 py-3 font-medium">Teacher</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Total</th>
                  <th className="px-5 py-3 font-medium">Marks entered</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.assessment_id} className="border-b border-slate-50 last:border-0">
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-700">{r.assessment_name}</div>
                      <div className="text-xs text-slate-400">{r.assessment_type}</div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {r.grade}-{r.section_name}
                    </td>
                    <td className="px-5 py-3 text-slate-600">{r.subject_name}</td>
                    <td className="px-5 py-3 text-slate-600">{r.teacher_name}</td>
                    <td className="px-5 py-3 text-slate-600">{r.assessment_date}</td>
                    <td className="px-5 py-3 text-slate-600">{r.total_marks}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          r.results_entered >= r.students_in_section && r.students_in_section > 0
                            ? 'bg-green-50 text-green-700'
                            : 'bg-orange-50 text-orange-700'
                        }`}
                      >
                        {r.results_entered}/{r.students_in_section}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/assessments/${r.assessment_id}/marks`}
                          style={writerOnly}
                          className="rounded-lg border border-blue-200 px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50"
                        >
                          Enter marks
                        </Link>
                        <button
                          onClick={() => openModal('edit', r)}
                          style={adminOnly}
                          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => openModal('delete', r)}
                          style={adminOnly}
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

      {/* Create / edit */}
      {(modal?.type === 'create' || modal?.type === 'edit') && (
        <Modal
          title={modal.type === 'create' ? 'New assessment' : 'Edit assessment'}
          onClose={closeModal}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <ErrorBox text={formError} />
            <Field label="Assessment name" error={fieldErrors.assessment_name}>
              <input
                className={inputClass}
                value={form.assessment_name}
                onChange={(e) => setField('assessment_name', e.target.value)}
                placeholder="e.g. Quiz 1"
              />
            </Field>
            <SelectField
              label="Type"
              value={form.assessment_type}
              onChange={(v) => setField('assessment_type', v)}
              error={fieldErrors.assessment_type}
              placeholder="Select a type"
              options={typeOptions}
            />
            <SelectField
              label="Class section"
              value={form.class_section_id}
              onChange={(v) => setField('class_section_id', v)}
              error={fieldErrors.class_section_id}
              placeholder="Select a class"
              options={sectionOptions}
            />
            <SelectField
              label="Subject"
              value={form.subject_id}
              onChange={(v) => setField('subject_id', v)}
              error={fieldErrors.subject_id}
              placeholder="Select a subject"
              options={subjectOptions}
            />
            <SelectField
              label="Teacher"
              value={form.teacher_id}
              onChange={(v) => setField('teacher_id', v)}
              error={fieldErrors.teacher_id}
              placeholder="Select a teacher"
              options={teacherOptions}
            />
            <div className="grid grid-cols-2 gap-4">
              <Field label="Date" error={fieldErrors.assessment_date}>
                <input
                  type="date"
                  className={inputClass}
                  value={form.assessment_date}
                  onChange={(e) => setField('assessment_date', e.target.value)}
                />
              </Field>
              <Field label="Total marks" error={fieldErrors.total_marks}>
                <input
                  type="number"
                  min="1"
                  className={inputClass}
                  value={form.total_marks}
                  onChange={(e) => setField('total_marks', e.target.value)}
                />
              </Field>
            </div>
            <FormButtons
              onCancel={closeModal}
              saving={saving}
              submitLabel={modal.type === 'create' ? 'Create assessment' : 'Save changes'}
            />
          </form>
        </Modal>
      )}

      {/* Delete */}
      {modal?.type === 'delete' && (
        <Modal title="Delete assessment?" onClose={closeModal}>
          <form onSubmit={handleSubmit}>
            <ErrorBox text={formError} />
            <p className="text-sm text-slate-500">
              {modal.row.assessment_name} ({modal.row.grade}-{modal.row.section_name}) will be
              deleted. Assessments that already have results cannot be deleted. Delete the
              results first.
            </p>
            <FormButtons onCancel={closeModal} saving={saving} submitLabel="Delete" danger />
          </form>
        </Modal>
      )}
    </div>
  )
}