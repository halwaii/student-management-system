import { useEffect, useState, useSyncExternalStore } from 'react'
import { Link, Navigate } from 'react-router-dom'
import Brand from '../components/Brand'
import { PageState } from '../components/PageState'
import { ThemeSelector } from '../components/Theme'
import { seedEnabled } from '../config/api'
import { authenticatedRequest, getUser, signOut, subscribe } from '../services/authSession'

function RecordsTable({ title, columns, heading, rows }) {
  return <section className="panel overflow-hidden">
    <div className="panel-heading"><h2>{title}</h2></div>
    {rows.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm">
      <thead><tr>{heading.map((label) => <th key={label} scope="col" className="px-4 py-2">{label}</th>)}</tr></thead>
      <tbody>{rows.map((row) => <tr key={row.id} className="border-t border-[var(--border)]">
        {columns.map((column) => <td key={column} className="px-4 py-3">{row[column] ?? '—'}</td>)}
      </tr>)}</tbody>
    </table></div> : <p className="px-4 pb-4 text-sm text-[var(--muted)]">No {title.toLowerCase()} records.</p>}
  </section>
}

export default function Account() {
  const user = useSyncExternalStore(subscribe, getUser)
  const [records, setRecords] = useState(null)
  const [error, setError] = useState('')
  const [logoutError, setLogoutError] = useState('')
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const userId = user?.id

  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()
    authenticatedRequest('/records/mine/', { signal: controller.signal }).then((data) => {
      if (!controller.signal.aborted) setRecords(data)
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.message)
    })
    return () => controller.abort()
  }, [attempt, userId])

  if (!user) return <Navigate to="/login" replace />
  return <main className="page mx-auto max-w-5xl">
    <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
      <Brand to="/" />
      <div className="flex flex-wrap items-center gap-2">
        {seedEnabled && <Link className="button button-secondary" to="/dashboard">Demo dashboard</Link>}
        <ThemeSelector />
        <button type="button" className="button button-secondary" disabled={busy} onClick={async () => {
          setBusy(true)
          setLogoutError('')
          try { await signOut() }
          catch (failure) { setLogoutError(failure.message) }
          finally { setBusy(false) }
        }}>{busy ? 'Signing out…' : 'Sign out'}</button>
      </div>
    </header>
    <div className="page-heading">
      <div><h1>My records</h1><p>{user.name ? user.name + ' · ' : ''}{user.email}</p></div>
    </div>
    {logoutError && <p className="mb-4" role="alert">{logoutError}</p>}
    {error ? <PageState role="alert" title="Records could not load" description={error}>
      <button className="button button-secondary" type="button" onClick={() => {
        setError('')
        setAttempt((value) => value + 1)
      }}>Try again</button>
    </PageState> : !records ? <PageState role="status" title="Loading your records" />
      : !records.student ? <PageState title="No student record is linked"
        description="Contact your institution if a student record should be linked to this account." />
      : <div className="grid gap-4">
        <section className="panel p-4">
          <h2 className="font-semibold">{records.student.name}</h2>
          <p className="text-sm text-[var(--muted)]">{records.student.department} · Student {records.student.id}</p>
        </section>
        <RecordsTable title="Enrollment" heading={['Course', 'Date', 'Semester']}
          columns={['course', 'date', 'semester']} rows={records.enrollment} />
        <RecordsTable title="Attendance" heading={['Subject', 'Date', 'Status']}
          columns={['subject', 'date', 'status']} rows={records.attendance} />
      </div>}
  </main>
}
