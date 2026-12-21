import { useState } from 'react'
import { useCampusQuery } from '../hooks/useCampusQuery'

export default function RelationSelect({ field, selectedLabel, ...props }) {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [revision, setRevision] = useState(0)
  const { data, error } = useCampusQuery('/records/' + field.source + '?' + new URLSearchParams({ q: query, page }), revision)
  const options = data?.results ?? []
  return <div>
    <input aria-label={'Find ' + field.label} placeholder={'Find ' + field.label.toLowerCase()} value={query}
      onChange={event => { setQuery(event.target.value); setPage(1) }} />
    <select {...props}>
      <option value="">{field.label}</option>
      {props.value && !options.some(row => row.id === props.value) && <option value={props.value}>{selectedLabel || '#' + props.value}</option>}
      {options.map(row => <option key={row.id} value={row.id}>{row.name} · {row.id}</option>)}
    </select>
    {error && <button type="button" onClick={() => setRevision(r => r + 1)}>{error} Retry</button>}
    {!data && !error && <small role="status">Loading choices…</small>}
    {data?.count > data?.page_size && <div>
      <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous choices</button>
      <button type="button" disabled={page * data.page_size >= data.count} onClick={() => setPage(page + 1)}>Next choices</button>
    </div>}
  </div>
}
