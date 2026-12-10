import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, CornerDownLeft, Search, X } from 'lucide-react'

export default function CommandPalette({ pages, onClose, onSelect }) {
  const modal = useRef(null)
  const input = useRef(null)
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const term = query.trim().toLowerCase()
  const matches = pages.filter(({ title, path, group }) => [title, path, group].some((value) => value.toLowerCase().includes(term)))

  useEffect(() => {
    const dialog = modal.current
    dialog.showModal()
    input.current.focus()
    return () => dialog.close()
  }, [])

  function handleKey(event) {
    if (!matches.length || !['ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter'].includes(event.key)) return
    if (['Home', 'End'].includes(event.key) && query) return
    event.preventDefault()
    if (event.key === 'Enter') {
      onSelect(matches[cursor].path)
      return
    }
    const step = event.key === 'ArrowDown' ? 1 : -1
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? matches.length - 1 : (cursor + step + matches.length) % matches.length
    setCursor(next)
    document.getElementById('command-option-' + next)?.scrollIntoView({ block: 'nearest' })
  }

  return <dialog className="modal command-modal" ref={modal} aria-label="Search campus pages"
    onCancel={(event) => { event.preventDefault(); onClose() }} onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <div className="command-inner">
      <div className="command-input"><Search size={22} aria-hidden="true" />
        <input ref={input} role="combobox" aria-label="Search pages" aria-controls="command-results" aria-expanded="true" aria-autocomplete="list"
          aria-activedescendant={matches.length ? 'command-option-' + cursor : undefined} placeholder="Search campus pages…"
          value={query} onChange={(event) => { setQuery(event.target.value); setCursor(0) }} onKeyDown={handleKey} />
        <button className="icon-button" type="button" onClick={onClose} aria-label="Close search"><X size={18} /></button>
      </div>
      <p className="command-caption">Go to page</p>
      <div className="command-results" role="listbox" id="command-results" aria-label="Matching pages">
        {matches.map(({ title, path, icon: Icon, group }, index) => <div key={path} id={'command-option-' + index} role="option"
          aria-selected={cursor === index} className="command-option" onPointerMove={() => setCursor(index)} onMouseDown={(event) => event.preventDefault()} onClick={() => onSelect(path)}>
          <span className="command-option-icon"><Icon size={16} /></span><span><strong>{title}</strong><small>{group}</small></span><ArrowUpRight size={15} />
        </div>)}
      </div>
      {!matches.length && <p className="command-empty" role="status">No pages match “{query.trim()}”.</p>}
      <div className="command-footer"><span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span><span><kbd><CornerDownLeft size={12} /></kbd> Open</span><span><kbd>Esc</kbd> Close</span></div>
    </div>
  </dialog>
}
