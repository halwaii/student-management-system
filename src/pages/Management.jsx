import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Filter, Pencil, Plus, Search, SearchX, Trash2, X } from 'lucide-react'
import Badge from '../components/Badge'
import { DeleteDialog, RecordDialog } from '../components/Dialogs'
import { modules } from '../data/modules'
import { cellText, initials } from '../utils/records'

const pageSize = 10

export default function Management({ moduleKey, records, save, remove, notify }) {
  const config = modules[moduleKey]
  const rows = records[moduleKey]
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const [filters, setFilters] = useState({})
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState(null)

  const filterOptions = config.filters.map((key) => {
    const field = config.columns.find((column) => column.key === key)
    const values = [...new Set(rows.map((row) => row[key]))]
    return { field, options: values.map((value) => ({ value: String(value), label: cellText(field, value, records) }))
      .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true })) }
  })
  const searchTerm = query.trim().toLowerCase()
  const matches = rows.filter((row) =>
    config.columns.some((field) => cellText(field, row[field.key], records).toLowerCase().includes(searchTerm)) &&
    Object.entries(filters).every(([key, value]) => !value || String(row[key]) === value),
  )
  const pages = Math.ceil(matches.length / pageSize) || 1
  const currentPage = Math.min(page, pages)
  const offset = (currentPage - 1) * pageSize
  const visible = matches.slice(offset, offset + pageSize)
  const filtered = Boolean(query) || Object.values(filters).some(Boolean)

  function updateQuery(value) {
    setParams(value ? { q: value } : {}, { replace: true })
    setPage(1)
  }

  async function onSave(values, id) {
    const error = await save(moduleKey, values, id)
    if (error) return error
    if (!id) {
      setFilters({})
      updateQuery('')
    }
    notify(config.singular, id ? 'updated' : 'added')
    return ''
  }

  async function onDelete(id) {
    const error = await remove(moduleKey, id)
    if (error) return error
    notify(config.singular, 'deleted')
    return ''
  }

  return (
    <div className="page">
      <header className="page-heading module-heading">
        <div className="module-title"><span className="module-icon"><config.icon size={24} aria-hidden="true" /></span><div><h1>{config.title}</h1><p>{config.description}</p></div></div>
        <button type="button" className="button button-primary" onClick={() => setDialog({ type: 'add' })}><Plus size={17} /> Add {config.singular}</button>
      </header>

      <section className="panel table-panel" aria-label={config.title + ' records'}>
        <div className="table-heading"><h2>All {config.title.toLowerCase()}</h2><span className="count-pill">{rows.length} {rows.length === 1 ? 'record' : 'records'}</span></div>
        <div className="table-toolbar">
          <label className="table-search"><Search size={17} /><input aria-label={'Search ' + config.title.toLowerCase()} placeholder={'Search ' + config.title.toLowerCase() + '?'}
            value={query} onChange={(event) => updateQuery(event.target.value)} /></label>
          <div className="table-filters">
            <Filter size={16} className="filter-icon" aria-hidden="true" />
            {filterOptions.map(({ field, options }) => (
              <select key={field.key} aria-label={'Filter by ' + field.label.toLowerCase()} value={filters[field.key] ?? ''}
                onChange={(event) => { setFilters({ ...filters, [field.key]: event.target.value }); setPage(1) }}>
                <option value="">{field.heading ?? field.label}</option>
                {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            ))}
            {filtered && <button className="text-button clear-filter" type="button" onClick={() => { setFilters({}); updateQuery('') }}><X size={14} /> Clear</button>}
          </div>
        </div>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Scrollable records table">
          <table>
            <thead><tr>{config.columns.map((field) => <th scope="col" key={field.key}>{field.heading ?? field.label}</th>)}<th scope="col">Actions</th></tr></thead>
            <tbody>
              {visible.map((row) => (
                <tr key={row.id}>
                  {config.columns.map((field, index) => {
                    const value = cellText(field, row[field.key], records)
                    return <td className={index === 0 || field.initials ? 'strong-cell' : ''} key={field.key}>
                      {field.initials ? <span className="table-person"><span className="initials" aria-hidden="true">{initials(value)}</span>{value}</span>
                        : ['status', 'availability'].includes(field.key) ? <Badge value={value} />
                        : field.key === 'departmentId' ? <Badge value={value} tone="department" />
                        : field.money ? <span className={'money-cell' + (field.key === 'pending' && row.pending > 0 ? ' money-outstanding' : '')}>{value}</span>
                        : value}
                    </td>
                  })}
                  <td><div className="row-actions">
                    <button className="icon-button" type="button" title="Edit record" aria-label={'Edit ' + (row.name ?? config.singular)} onClick={() => setDialog({ type: 'edit', record: row })}><Pencil size={16} /></button>
                    <button className="icon-button delete-button" type="button" title="Delete record" aria-label={'Delete ' + (row.name ?? config.singular)} onClick={() => setDialog({ type: 'delete', record: row })}><Trash2 size={16} /></button>
                  </div></td>
                </tr>
              ))}
              {!visible.length && <tr><td colSpan={config.columns.length + 1}><div className="empty-state"><SearchX size={27} /><strong>{filtered ? 'No matching records' : 'No records yet'}</strong><p>{filtered ? 'Try another search or clear your filters.' : 'Use the add button to create your first record.'}</p></div></td></tr>}
            </tbody>
          </table>
        </div>
        <footer className="table-footer">
          <p>{matches.length ? 'Showing ' + (offset + 1) + '?' + (offset + visible.length) + ' of ' + matches.length : 'Showing 0 records'}</p>
          <div className="pagination">
            <button type="button" className="icon-button" aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={18} /></button>
            <span>Page {currentPage} of {pages}</span>
            <button type="button" className="icon-button" aria-label="Next page" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}><ChevronRight size={18} /></button>
          </div>
        </footer>
      </section>
      {dialog?.type === 'delete' && <DeleteDialog moduleKey={moduleKey} config={config} records={records} record={dialog.record} onClose={() => setDialog(null)} onDelete={onDelete} />}
      {dialog && dialog.type !== 'delete' && <RecordDialog config={config} records={records} record={dialog.record} onClose={() => setDialog(null)} onSave={onSave} />}
    </div>
  )
}
