import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowLeftRight, ChevronLeft, ChevronRight, Filter, Pencil, Plus, Search, SearchX, Trash2, X } from 'lucide-react'
import AnimatedNumber from '../components/AnimatedNumber'
import Badge from '../components/Badge'
import { DeleteDialog, RecordDialog } from '../components/Dialogs'
import { modules } from '../data/modules'
import { campusModules } from '../data/campusModules'
import { personalWorkspace } from '../config/api'
import { moduleInsights } from '../data/moduleInsights'
import { cellText, dateKey, initials } from '../utils/records'

import RelationSelect from '../components/RelationSelect'
import { useCampusQuery } from '../hooks/useCampusQuery'
import { authenticatedRequest } from '../services/authSession'

const pageSize = 10
const recordTitles = { attendance: 'Attendance records', enrollment: 'All enrollments', fees: 'Fee records', library: 'Book catalogue' }

function RecordTable({ children, label }) {
  const ref = useRef(null)
  const [overflow, setOverflow] = useState(false)

  useEffect(() => {
    const element = ref.current
    const measure = () => setOverflow(element.scrollWidth > element.clientWidth + 1)
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    observer.observe(element.firstElementChild)
    measure()
    return () => observer.disconnect()
  }, [])

  return <>
    {overflow && <p className="table-overflow-hint" id="table-overflow-hint"><ArrowLeftRight size={14} aria-hidden="true" /> Scroll sideways for more columns</p>}
    <div ref={ref} className="table-scroll" tabIndex={0} role="region" aria-label={label} aria-describedby={overflow ? 'table-overflow-hint' : undefined}>{children}</div>
  </>
}

function Pagination({ current, pages, onChange }) {
  const middle = Math.min(Math.max(current, 2), pages - 1)
  const numbers = pages <= 3 ? Array.from({ length: pages }, (_, index) => index + 1) : [1, middle, pages]

  return <nav className="pagination" aria-label="Records pagination">
    <button type="button" className="icon-button" aria-label="Previous page" disabled={current === 1} onClick={() => onChange(current - 1)}><ChevronLeft size={17} /></button>
    {numbers.map((number, index) => <span key={number} className="pagination-step">
      {index > 0 && number - numbers[index - 1] > 1 && <span aria-hidden="true">…</span>}
      <button type="button" className="icon-button" aria-label={'Page ' + number} aria-current={current === number ? 'page' : undefined} onClick={() => onChange(number)}>{number}</button>
    </span>)}
    <button type="button" className="icon-button" aria-label="Next page" disabled={current === pages} onClick={() => onChange(current + 1)}><ChevronRight size={17} /></button>
  </nav>
}

function RecordCell({ field, row, records, scheduled }) {
  const value = row.labels?.[field.key] ?? cellText(field, row[field.key], records)
  if (field.initials || field.source === 'students') return <span className="table-person">{value !== '—' && <span className="initials" aria-hidden="true">{initials(value)}</span>}{value}</span>
  if (['status', 'availability'].includes(field.key)) return <Badge value={value} />
  if (['departmentId', 'courseId', 'category'].includes(field.key)) return <Badge value={value} tone="category" categoryIndex={records[field.source]?.findIndex(({ id }) => id === row[field.key])} />
  if (scheduled && field.key === 'date') return <span className="exam-table-date">{value} <Badge value="Scheduled" /></span>
  if (field.money) return <span className={'money-cell' + (field.key === 'pending' && row.pending > 0 ? ' money-outstanding' : '')}>{value}</span>
  return value
}

export default function Management({ moduleKey, records, save, remove, notify, refreshSummary }) {
  const config = (personalWorkspace ? campusModules : modules)[moduleKey]
  const [tone, family, summarize] = moduleInsights[moduleKey]
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const [filters, setFilters] = useState({})
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState(null)
  const addButton = useRef(null)
  const dialogOrigin = useRef(null)

  const [revision, setRevision] = useState(0)
  const endpoint = '/records/' + moduleKey
  const remote = useCampusQuery(personalWorkspace ? endpoint + '?' + new URLSearchParams({
    page, q: query, ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value)),
  }) : null, revision)
  const rows = personalWorkspace ? remote.data?.results ?? [] : records[moduleKey]
  async function write(method, body) {
    const item = dialog?.record
    try {
      await authenticatedRequest(endpoint + (item ? '/' + item.id : ''), { method, body, version: item?.version })
      refreshSummary()
      setRevision(n => n + 1)
      return ''
    } catch (error) {
      if (error.status === 412 || error.status === 404) setRevision(n => n + 1)
      return method !== 'DELETE' && error.fields ? error : error.message
    }
  }

  const filterOptions = config.filters.map((key) => {
    const field = config.columns.find((column) => column.key === key)
    if (personalWorkspace) return { field }
    const values = [...new Set(rows.map((row) => row[key]))]
    return { field, options: values.map((value) => ({ value: String(value), label: cellText(field, value, records) }))
      .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true })) }
  })
  const searchTerm = query.trim().toLowerCase()
  const matches = personalWorkspace ? rows : rows.filter((row) =>
    config.columns.some((field) => cellText(field, row[field.key], records).toLowerCase().includes(searchTerm)) &&
    Object.entries(filters).every(([key, value]) => !value || String(row[key]) === value),
  )
  const count = personalWorkspace ? remote.data?.count ?? 0 : matches.length
  const pages = Math.ceil(count / pageSize) || 1
  const currentPage = Math.min(page, pages)
  const offset = (currentPage - 1) * pageSize
  const visible = personalWorkspace ? rows : matches.slice(offset, offset + pageSize)
  const filtered = Boolean(query) || Object.values(filters).some(Boolean)
  const today = dateKey()

  function openDialog(event, next) {
    dialogOrigin.current = event.currentTarget
    setDialog(next)
  }

  function closeDialog() {
    setDialog(null)
    requestAnimationFrame(() => {
      const origin = dialogOrigin.current
      const target = origin?.isConnected ? origin : addButton.current
      target?.focus()
    })
  }

  function updateQuery(value) {
    setParams(value ? { q: value } : {}, { replace: true })
    setPage(1)
  }

  async function onSave(values, id) {
    const error = personalWorkspace ? await write(id ? 'PATCH' : 'POST', values) : await save(moduleKey, values, id)
    if (error) return error
    if (!id) {
      setFilters({})
      updateQuery('')
    }
    notify(id ? 'Changes saved.' : 'New ' + config.singular + ' added.')
    return ''
  }

  async function onDelete(id) {
    const error = personalWorkspace ? await write('DELETE') : await remove(moduleKey, id)
    if (error) return error
    notify(config.singular[0].toUpperCase() + config.singular.slice(1) + ' deleted.')
    return ''
  }

  return <div className={'page management-page metric-' + tone} data-family={family}>
    <header className="page-heading module-heading blueprint">
      <div className="module-title"><span className="module-icon"><config.icon size={26} aria-hidden="true" /></span><div><h1>{config.title}</h1><p>{config.description}</p></div></div>
      <button ref={addButton} type="button" className="button button-primary" onClick={(event) => openDialog(event, { type: 'add' })}><Plus size={17} /> Add {config.singular}</button>
    </header>
    <dl className="module-stats" aria-label={config.title + ' summary'}>
      {(personalWorkspace ? [['Matching records', count]] : summarize(rows, records)).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{typeof value === 'number' ? <AnimatedNumber value={value} /> : value}</dd></div>)}
    </dl>
    <section className="panel table-panel" aria-label={config.title + ' records'}>
      <div className="table-heading"><h2>{(!personalWorkspace && recordTitles[moduleKey]) || 'All ' + config.title.toLowerCase()}</h2><span className="count-pill">{personalWorkspace ? count : rows.length}</span></div>
      <div className="table-toolbar">
        <label className="table-search"><Search size={17} /><input aria-label={'Search ' + config.title.toLowerCase()} placeholder={'Search ' + config.title.toLowerCase() + '…'}
          value={query} onChange={(event) => updateQuery(event.target.value)} /></label>
        <div className="table-filters"><Filter size={16} className="filter-icon" aria-hidden="true" />
          {filterOptions.map(({ field, options }) => personalWorkspace ? <RelationSelect key={field.key} field={field}
            aria-label={'Filter by ' + field.label.toLowerCase()} value={filters[field.key] ?? ''}
            onChange={event => { setFilters({ ...filters, [field.key]: event.target.value }); setPage(1) }} /> : <select key={field.key} aria-label={'Filter by ' + field.label.toLowerCase()} value={filters[field.key] ?? ''}
            onChange={(event) => { setFilters({ ...filters, [field.key]: event.target.value }); setPage(1) }}>
            <option value="">{field.heading ?? field.label}</option>
            {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>)}
          {filtered && <button className="text-button clear-filter" type="button" onClick={() => { setFilters({}); updateQuery('') }}><X size={14} /> Clear</button>}
        </div>
      </div>
      <RecordTable label={config.title + ' table'}>
        <table>
          <thead><tr>{config.columns.map((field) => <th scope="col" key={field.key}>{field.heading ?? field.label}</th>)}<th scope="col">Actions</th></tr></thead>
          <tbody>
            {visible.map((row) => <tr key={row.id}>
              {config.columns.map((field, index) => <td data-column={field.key} className={index === 0 || field.initials ? 'strong-cell' : ''} key={field.key}>
                <RecordCell field={field} row={row} records={records} scheduled={moduleKey === 'examinations' && row.date >= today} />
              </td>)}
              <td><div className="row-actions">
                <button className="icon-button" type="button" title="Edit record" aria-label={'Edit ' + (row.name ?? config.singular)} onClick={(event) => openDialog(event, { type: 'edit', record: row })}><Pencil size={16} /></button>
                <button className="icon-button delete-button" type="button" title="Delete record" aria-label={'Delete ' + (row.name ?? config.singular)} onClick={(event) => openDialog(event, { type: 'delete', record: row })}><Trash2 size={16} /></button>
              </div></td>
            </tr>)}
            {personalWorkspace && !remote.data && <tr><td colSpan={config.columns.length + 1}>
              {remote.error ? <div role="alert">{remote.error} <button onClick={() => setRevision(n => n + 1)}>Retry</button></div> : <p role="status">Loading records…</p>}
            </td></tr>}
            {(!personalWorkspace || remote.data) && !visible.length && <tr><td colSpan={config.columns.length + 1}><div className="empty-state"><SearchX size={27} /><strong>{filtered ? 'No matching records' : 'No records yet'}</strong><p>{filtered ? 'Try another search or clear your filters.' : 'Use the add button to create your first record.'}</p></div></td></tr>}
          </tbody>
        </table>
      </RecordTable>
      <footer className="table-footer">
        <p role="status">{count ? 'Showing ' + (offset + 1) + '–' + (offset + visible.length) + ' of ' + count : 'Showing 0 records'}</p>
        <Pagination current={currentPage} pages={pages} onChange={setPage} />
      </footer>
    </section>
    {dialog?.type === 'delete' && <DeleteDialog moduleKey={moduleKey} config={config} records={records} record={dialog.record} onClose={closeDialog} onDelete={onDelete} />}
    {dialog && dialog.type !== 'delete' && <RecordDialog config={config} records={records} record={dialog.record} onClose={closeDialog} onSave={onSave} />}
  </div>
}
