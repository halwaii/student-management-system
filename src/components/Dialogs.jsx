import { useEffect, useRef, useState } from 'react'
import { CircleAlert, Pencil, Plus, Trash2, TriangleAlert, X } from 'lucide-react'
import { dateKey, planDeletion } from '../utils/records'

import RelationSelect from './RelationSelect'

function Dialog({ title, description, onClose, icon: Icon, danger = false, pending = false, children }) {
  const ref = useRef(null)
  const [closing, setClosing] = useState(false)

  function dismiss() {
    if (!pending) finish()
  }

  function finish() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) onClose()
    else setClosing(true)
  }

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    dialog.querySelector('[data-autofocus]')?.focus()
    return () => dialog.close()
  }, [])

  return (
    <dialog ref={ref} className={'modal' + (danger ? ' modal-danger' : '') + (closing ? ' modal-closing' : '')} aria-busy={pending || undefined} aria-labelledby="dialog-title" aria-describedby="dialog-description"
      onCancel={(event) => { event.preventDefault(); dismiss() }}
      onAnimationEnd={(event) => { if (closing && event.target === ref.current && event.animationName === 'modal-exit') onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss() }}>
      <div className="modal-inner">
        <header className="modal-header">
          <span className="modal-icon"><Icon size={21} aria-hidden="true" /></span>
          <div className="modal-title"><h2 id="dialog-title">{title}</h2><p id="dialog-description">{description}</p></div>
          <button type="button" className="icon-button" aria-label="Close dialog" disabled={pending || closing} onClick={dismiss}><X size={20} /></button>
        </header>
        {children({ dismiss, finish, closing })}
      </div>
    </dialog>
  )
}

function FormError({ message }) {
  return message && <p className="form-error" role="alert"><CircleAlert size={16} aria-hidden="true" />{message}</p>
}

export function RecordDialog({ config, records, record, onClose, onSave }) {
  const [draft, setDraft] = useState(() => Object.fromEntries(config.fields.map((field) => [
    field.key, record?.[field.key] ?? (field.type === 'date' && !field.optional ? dateKey() : ''),
  ])))
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [pending, setPending] = useState(false)
  const action = record ? 'Edit' : 'Add'

  async function submit(event, finish) {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(config.fields.map(({ key, type }) => [
      key, type === 'number' && draft[key] !== '' ? Number(draft[key]) : String(draft[key]).trim(),
    ]))
    if (pending) return
    setPending(true)
    const failure = await onSave(values, record?.id)
    if (failure?.fields) {
      setFieldErrors(failure.fields)
      const first = config.fields.find(field => failure.fields[field.key])
      if (first) form.elements.namedItem(first.key)?.focus()
      else setError(failure.message)
    } else if (failure) {
      const invalid = failure === 'Paid amount cannot exceed total fees.' ? 'paid'
        : config.fields.find(({ label }) => failure === label + ' already exists.' || failure === 'Enter a value for ' + label.toLowerCase() + '.')?.key
      if (invalid) {
        setFieldErrors({ [invalid]: failure })
        form.elements.namedItem(invalid)?.focus()
      } else setError(failure)
    } else finish()
    setPending(false)
  }

  return (
    <Dialog icon={record ? Pencil : Plus} pending={pending} title={action + ' ' + config.singular} description={record ? 'Update the existing record.' : 'Enter the details for the new record.'} onClose={onClose}>
      {({ dismiss, finish, closing }) => <form onSubmit={(event) => submit(event, finish)}>
        <div className="form-fields">
          {config.fields.map((field, index) => {
            const options = field.source && !config.native
              ? records[field.source].map((row) => ({ value: row.id, label: field.source === 'students' ? row.name + ' · ' + (row.studentId ?? row.id) : row.name }))
              : field.choices?.map((item) => ({ value: item, label: item }))
            const inputProps = {
              name: field.key, id: 'form-' + field.key, value: draft[field.key],
              required: !field.optional,
              'data-autofocus': index === 0 ? '' : undefined,
              'aria-invalid': fieldErrors[field.key] ? true : undefined,
              'aria-describedby': fieldErrors[field.key] ? 'error-' + field.key : undefined,
              onInvalid: (event) => {
                const message = event.currentTarget.validationMessage
                setFieldErrors((errors) => ({ ...errors, [field.key]: message }))
              },
              onChange: (event) => {
                setDraft({ ...draft, [field.key]: event.target.value })
                setFieldErrors((errors) => ({ ...errors, [field.key]: '', ...(field.key === 'total' ? { paid: '' } : {}) }))
                setError('')
              },
            }
            return (
              <div className={field.type === 'textarea' ? 'form-field full-width' : 'form-field'} key={field.key}>
                <label htmlFor={inputProps.id}>{field.label}{field.optional && <small>Optional</small>}</label>
                {config.native && field.source ? <RelationSelect field={field} selectedLabel={record?.labels?.[field.key]} {...inputProps} /> : options ? (
                  <select {...inputProps}>
                    <option value="">{field.optional ? 'None' : 'Select ' + field.label.toLowerCase()}</option>
                    {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                ) : field.type === 'textarea' ? <textarea {...inputProps} rows={3} maxLength={300} /> : (
                  <input {...inputProps} type={field.type ?? 'text'} min={field.min} max={field.max}
                    placeholder={field.example} maxLength={field.maxLength ?? (field.type === 'tel' ? 18 : 120)}
                    pattern={field.pattern ?? (field.type === 'tel' ? '[+]?[0-9][0-9 .\\-]{6,16}[0-9]' : undefined)} />
                )}
                {fieldErrors[field.key] && <small className="field-error" id={'error-' + field.key} role="alert">{fieldErrors[field.key]}</small>}
              </div>
            )
          })}
        </div>
        <FormError message={error} />
        <div className="modal-actions">
          <button type="button" className="button button-secondary" disabled={pending || closing} onClick={dismiss}>Cancel</button>
          <button type="submit" disabled={pending || closing} className="button button-primary">{pending ? 'Saving…' : record ? 'Save changes' : 'Add ' + config.singular}</button>
        </div>
      </form>}
    </Dialog>
  )
}

export function DeleteDialog({ moduleKey, config, records, record, onClose, onDelete }) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const { linkedCount, releasedCount } = config.native
    ? { linkedCount: 0, releasedCount: 0 }
    : planDeletion(records, moduleKey, record.id)
  const label = record.name ? '“' + record.name + '”' : 'this ' + config.singular

  return (
    <Dialog icon={Trash2} danger pending={pending} title={'Delete ' + config.singular + '?'} description={'You are about to delete ' + label + '.'} onClose={onClose}>
      {({ dismiss, finish, closing }) => <>
      <div className="delete-details">
        <TriangleAlert size={20} />
        <div>
          <p>This action is permanent.</p>
          {config.native && <p>MySQL blocks deletion while other records reference this record.</p>}
          {linkedCount > 0 && <p>{linkedCount} linked {linkedCount === 1 ? 'record will' : 'records will'} also be deleted.</p>}
          {releasedCount > 0 && <p>{releasedCount} library {releasedCount === 1 ? 'loan will' : 'loans will'} be cleared.</p>}
        </div>
      </div>
      <FormError message={error} />
      <div className="modal-actions">
        <button data-autofocus type="button" className="button button-secondary" disabled={pending || closing} onClick={dismiss}>Cancel</button>
        <button type="button" className="button button-danger" disabled={pending || closing} onClick={async () => {
          setPending(true)
          const failure = await onDelete(record.id)
          if (failure) setError(failure)
          else finish()
          setPending(false)
        }}>{pending ? 'Deleting…' : 'Delete ' + config.singular}</button>
      </div>
      </>}
    </Dialog>
  )
}
