import { useCallback, useEffect, useState } from 'react'
import { Plus, Search, Pencil, Trash2 } from 'lucide-react'
import { Modal, Field, ErrorBox, Banner, FormButtons, inputClass } from './Ui'

export default function CrudPage({
  title,
  singular,
  idKey,
  service,
  fields,
  columns,
  describe,
  searchable = false,
  searchPlaceholder = 'Search...',
}) {
  const emptyForm = Object.fromEntries(fields.map((f) => [f.name, '']))

  const [rows, setRows] = useState([])
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  // modal = { type: 'form' | 'delete', row? }  (row present when editing)
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)

  // Debounce the search box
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
    if (row) {
      setForm(
        Object.fromEntries(fields.map((f) => [f.name, row[f.name] == null ? '' : String(row[f.name])]))
      )
    } else {
      setForm(emptyForm)
    }
  }

  function openDelete(row) {
    setModal({ type: 'delete', row })
    setFormError(null)
  }

  function closeModal() {
    setModal(null)
  }

  function buildBody() {
    const body = {}
    fields.forEach((f) => {
      const v = form[f.name]
      if (f.type === 'number') body[f.name] = v === '' ? undefined : Number(v)
      else body[f.name] = v.trim() === '' ? (f.required ? '' : null) : v.trim()
    })
    return body
  }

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
        await service.update(modal.row[idKey], buildBody())
        setMessage(`${singular} updated.`)
      } else {
        await service.create(buildBody())
        setMessage(`${singular} created.`)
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
        // 409 DUPLICATE / IN_USE etc.
        setFormError(err.message || 'Something went wrong')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {rows.length} record{rows.length === 1 ? '' : 's'} found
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

      {searchable && (
        <div className="relative w-72">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
          />
        </div>
      )}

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
                  {columns.map((c) => (
                    <th key={c.label} className="px-5 py-3 font-medium">
                      {c.label}
                    </th>
                  ))}
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r[idKey]} className="border-b border-slate-50 last:border-0">
                    {columns.map((c) => (
                      <td key={c.label} className="px-5 py-3 text-slate-600">
                        {c.render ? c.render(r) : r[c.key] ?? '—'}
                      </td>
                    ))}
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openForm(r)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => openDelete(r)}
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
        <Modal
          title={`${modal.row ? 'Edit' : 'Add'} ${singular.toLowerCase()}`}
          onClose={closeModal}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <ErrorBox text={formError} />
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
                {f.help && <p className="mt-1 text-xs text-slate-400">{f.help}</p>}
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
              {describe(modal.row)} will be permanently deleted. Records that other data depends
              on cannot be deleted.
            </p>
            <FormButtons onCancel={closeModal} saving={saving} submitLabel="Delete" danger />
          </form>
        </Modal>
      )}
    </div>
  )
}