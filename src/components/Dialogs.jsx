import { useEffect, useRef, useState } from 'react'
import { TriangleAlert, X } from 'lucide-react'
import { dateKey, planDeletion } from '../utils/records'

function Dialog({ title, description, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog ref={ref} className="modal" aria-labelledby="dialog-title" aria-describedby="dialog-description"
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="modal-inner">
        <header className="modal-header">
          <div><h2 id="dialog-title">{title}</h2><p id="dialog-description">{description}</p></div>
          <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={20} /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

export function RecordDialog({ config, records, record, onClose, onSave }) {
  const [draft, setDraft] = useState(() => Object.fromEntries(config.fields.map((field) => [
    field.key, record?.[field.key] ?? (field.type === 'date' ? dateKey() : ''),
  ])))
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const action = record ? 'Edit' : 'Add'

  async function submit(event) {
    event.preventDefault()
    const values = Object.fromEntries(config.fields.map(({ key, type }) => [
      key, type === 'number' ? Number(draft[key]) : String(draft[key]).trim(),
    ]))
    if (pending) return
    setPending(true)
    setError(await onSave(values, record?.id))
    setPending(false)
  }

  return (
    <Dialog title={action + ' ' + config.singular} description={record ? 'Update the existing record.' : 'Enter the details for the new record.'} onClose={pending ? () => {} : onClose}>
      <form onSubmit={submit}>
        <div className="form-fields">
          {config.fields.map((field) => {
            const options = field.source
              ? records[field.source].map((row) => ({ value: row.id, label: field.source === 'students' ? row.name + ' ? ' + row.studentId : row.name }))
              : field.choices?.map((item) => ({ value: item, label: item }))
            const inputProps = {
              name: field.key, id: 'form-' + field.key, value: draft[field.key],
              required: !field.optional,
              onChange: (event) => { setDraft({ ...draft, [field.key]: event.target.value }); setError('') },
            }
            return (
              <div className={field.type === 'textarea' ? 'form-field full-width' : 'form-field'} key={field.key}>
                <label htmlFor={inputProps.id}>{field.label}{field.optional && <small>Optional</small>}</label>
                {options ? (
                  <select {...inputProps}>
                    <option value="">{field.optional ? 'None' : 'Select ' + field.label.toLowerCase()}</option>
                    {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                ) : field.type === 'textarea' ? <textarea {...inputProps} rows={3} maxLength={300} /> : (
                  <input {...inputProps} type={field.type ?? 'text'} min={field.min} max={field.max}
                    placeholder={field.example} maxLength={field.type === 'tel' ? 18 : 120}
                    pattern={field.type === 'tel' ? '[+]?[0-9][0-9 .\\-]{6,16}[0-9]' : undefined} />
                )}
              </div>
            )
          })}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="button button-secondary" disabled={pending} onClick={onClose}>Cancel</button>
          <button type="submit" disabled={pending} className="button button-primary">{pending ? 'Saving?' : record ? 'Save changes' : 'Add ' + config.singular}</button>
        </div>
      </form>
    </Dialog>
  )
}

export function DeleteDialog({ moduleKey, config, records, record, onClose, onDelete }) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const { linkedCount, releasedCount } = planDeletion(records, moduleKey, record.id)
  const label = record.name ? '?' + record.name + '?' : 'this ' + config.singular

  return (
    <Dialog title={'Delete ' + config.singular + '?'} description={'You are about to delete ' + label + '.'} onClose={pending ? () => {} : onClose}>
      <div className="delete-details">
        <TriangleAlert size={20} />
        <div>
          <p>This action is permanent.</p>
          {linkedCount > 0 && <p>{linkedCount} linked {linkedCount === 1 ? 'record will' : 'records will'} also be deleted.</p>}
          {releasedCount > 0 && <p>{releasedCount} library {releasedCount === 1 ? 'loan will' : 'loans will'} be cleared.</p>}
        </div>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions">
        <button type="button" className="button button-secondary" disabled={pending} onClick={onClose}>Cancel</button>
        <button type="button" className="button button-danger" disabled={pending} onClick={async () => {
          setPending(true)
          setError(await onDelete(record.id))
          setPending(false)
        }}>{pending ? 'Deleting?' : 'Delete ' + config.singular}</button>
      </div>
    </Dialog>
  )
}
