import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Search, Pencil, Trash2, KeyRound, Copy, Check } from 'lucide-react'
import { staffService } from '../../services/staffService'
import { Modal, Field, ErrorBox, Banner, FormButtons, inputClass } from './Ui'

export default function StaffPage({ kind, title, singular, idKey, fields }) {
  const service = useMemo(() => staffService(kind), [kind])
  const emptyForm = useMemo(() => Object.fromEntries(fields.map((f) => [f.name, ''])), [fields])
  const hasDepartment = fields.some((f) => f.name === 'department')

  const [rows, setRows] = useState([])
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  // modal = { type: 'form' | 'delete', row? }
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)

  // Shown once after an account is created or a password is reset
  const [creds, setCreds] = useState(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setSearch(q), 400)
    return () => clearTimeout(t)
  }, [q])

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await service.list(search ? { q: search } : {})
      setRows(res.data)
    } catch (err) {
      setError(err.message || `Failed to load ${title.toLowerCase()}`)
    } finally {
      setLoading(false)
    }
  }, [service, search, title])

  useEffect(() => {
    load()
  }, [load])

  function setField(name, value) {
    setForm((f) => ({ ...f, [name]: value }))
    setFieldErrors((e) => ({ ...e, [name]: undefined }))
  }

  function openForm(row) {
    setModal({ type: 'form', row })
    setFieldErrors({})
    setFormError(null)
    setForm(
      row
        ? Object.fromEntries(fields.map((f) => [f.name, row[f.name] == null ? '' : String(row[f.name])]))
        : emptyForm
    )
  }

  function closeModal() {
    setModal(null)
  }

  const nameOf = (r) => `${r.first_name} ${r.last_name}`

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setFieldErrors({})
    setFormError(null)

    try {
      if (modal.type === 'delete') {
        await service.remove(modal.row[idKey])
        setMessage(`${singular} deleted.`)
      } else if (modal.row) {
        await service.update(modal.row[idKey], form)
        setMessage(`${singular} updated.`)
      } else {
        const res = await service.create(form)
        setCreds({
          name: nameOf(res.data.person),
          ...res.data.credentials,
          isNew: true,
        })
        setCopied(false)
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
        setFormError(err.message || 'Something went wrong')
      }
    } finally {
      setSaving(false)
    }
  }

  async function issueCredentials(row) {
    const question = row.login_id
      ? `Generate a new password for ${nameOf(row)}? Their current password will stop working.`
      : `Create a login for ${nameOf(row)}?`
    if (!window.confirm(question)) return
    try {
      setError(null)
      const res = await service.credentials(row[idKey])
      setCreds({ name: nameOf(row), ...res.data.credentials, isNew: !row.login_id })
      setCopied(false)
      await load()
    } catch (err) {
      setError(err.message || 'Could not issue credentials')
    }
  }

  async function toggleActive(row) {
    try {
      setError(null)
      await service.setActive(row[idKey], !row.is_active)
      setMessage(`Account ${row.is_active ? 'disabled' : 'enabled'} for ${nameOf(row)}.`)
      await load()
    } catch (err) {
      setError(err.message || 'Could not update the account')
    }
  }

  async function copyCreds() {
    try {
      await navigator.clipboard.writeText(`ID: ${creds.login_id}\nPassword: ${creds.password}`)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {rows.length} record{rows.length === 1 ? '' : 's'}. Each person gets an ID and password to sign in.
          </p>
        </div>
        <button
          onClick={() => openForm(null)}
          className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          <Plus size={16} /> Add {singular.toLowerCase()}
        </button>
      </div>

      <Banner kind="success" text={message} onClose={() => setMessage(null)} />
      <Banner kind="error" text={error} onClose={() => setError(null)} />

      <div className="relative w-72">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name or email"
          className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading...</p>
        ) : rows.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-400">No records found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-400">
                  <th className="px-5 py-3 font-medium">Name</th>
                  {hasDepartment && <th className="px-5 py-3 font-medium">Department</th>}
                  <th className="px-5 py-3 font-medium">Contact</th>
                  <th className="px-5 py-3 font-medium">Login ID</th>
                  <th className="px-5 py-3 font-medium">Account</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r[idKey]} className="border-b border-slate-50 last:border-0">
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-700">{nameOf(r)}</div>
                      <div className="text-xs text-slate-400">{r.email}</div>
                    </td>
                    {hasDepartment && <td className="px-5 py-3 text-slate-600">{r.department}</td>}
                    <td className="px-5 py-3 text-slate-600">{r.contact_number ?? '—'}</td>
                    <td className="px-5 py-3">
                      {r.login_id ? (
                        <code className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">
                          {r.login_id}
                        </code>
                      ) : (
                        <span className="text-xs text-slate-400">No login yet</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      {r.login_id ? (
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            r.is_active ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {r.is_active ? 'Active' : 'Disabled'}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => issueCredentials(r)}
                          className="flex items-center gap-1 rounded-lg border border-blue-200 px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50"
                          title={r.login_id ? 'Generate a new password' : 'Create a login'}
                        >
                          <KeyRound size={14} /> {r.login_id ? 'New password' : 'Create login'}
                        </button>
                        {r.login_id && (
                          <button
                            onClick={() => toggleActive(r)}
                            className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
                          >
                            {r.is_active ? 'Disable' : 'Enable'}
                          </button>
                        )}
                        <button
                          onClick={() => openForm(r)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => setModal({ type: 'delete', row: r })}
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

      {modal?.type === 'form' && (
        <Modal title={`${modal.row ? 'Edit' : 'Add'} ${singular.toLowerCase()}`} onClose={closeModal}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <ErrorBox text={formError} />
            {!modal.row && (
              <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700">
                An ID and password are generated automatically and shown once after you save.
              </p>
            )}
            {fields.map((f) => (
              <Field
                key={f.name}
                label={`${f.label}${f.required ? ' *' : ''}`}
                error={fieldErrors[f.name]}
              >
                <input
                  type={f.type || 'text'}
                  className={inputClass}
                  value={form[f.name]}
                  placeholder={f.placeholder}
                  onChange={(e) => setField(f.name, e.target.value)}
                />
              </Field>
            ))}
            <FormButtons
              onCancel={closeModal}
              saving={saving}
              submitLabel={modal.row ? 'Save changes' : `Create ${singular.toLowerCase()}`}
            />
          </form>
        </Modal>
      )}

      {modal?.type === 'delete' && (
        <Modal title={`Delete ${singular.toLowerCase()}?`} onClose={closeModal}>
          <form onSubmit={handleSubmit}>
            <ErrorBox text={formError} />
            <p className="text-sm text-slate-500">
              {nameOf(modal.row)} and their login will be deleted. If they are linked to attendance
              or assessment records, disable the account instead.
            </p>
            <FormButtons onCancel={closeModal} saving={saving} submitLabel="Delete" danger />
          </form>
        </Modal>
      )}

      {creds && (
        <Modal title={creds.isNew ? 'Login created' : 'New password issued'} onClose={() => setCreds(null)}>
          <p className="text-sm text-slate-600">
            Give these details to <strong>{creds.name}</strong>. The password is shown{' '}
            <strong>only now</strong> and cannot be viewed again. If it is lost, issue a new one.
          </p>
          <div className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div>
              <p className="text-xs text-slate-400">ID</p>
              <p className="font-mono text-lg font-semibold text-slate-800">{creds.login_id}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Password</p>
              <p className="font-mono text-lg font-semibold text-slate-800">{creds.password}</p>
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={copyCreds}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              onClick={() => setCreds(null)}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Done
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
