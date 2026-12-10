import { lazy, Suspense, useEffect, useState } from 'react'
import { CircleCheck, X } from 'lucide-react'
import { Route, Routes } from 'react-router-dom'
import { NotFound, PageState } from './components/PageState'
import Layout from './components/Layout'
import { modules } from './data/modules'
import { useRecords } from './hooks/useRecords'
import Management from './pages/Management'

const Dashboard = lazy(() => import('./pages/Dashboard'))

export default function App() {
  const { records, loading, error, retry, save, remove } = useRecords()
  const [toast, setToast] = useState(null)

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 3600)
    return () => window.clearTimeout(timer)
  }, [toast])

  function notify(label, action) {
    setToast({ message: label[0].toUpperCase() + label.slice(1) + ' ' + action + ' successfully.' })
  }

  const state = loading
    ? <PageState role="status" title="Loading records" description="Getting the latest college records." />
    : error && <PageState role="alert" title="Records could not load" description={error}><button className="button button-primary" type="button" onClick={retry}>Try again</button></PageState>

  return (
    <>
      <Routes>
        <Route element={<Layout records={records} />}>
          <Route index element={state || <Suspense fallback={<p className="page">Loading dashboard?</p>}><Dashboard records={records} /></Suspense>} />
          {Object.keys(modules).map((key) => (
            <Route key={key} path={key} element={state || <Management key={key} moduleKey={key} records={records} save={save} remove={remove} notify={notify} />} />
          ))}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      <div className="toast-region" role="status" aria-live="polite">
        {toast && <div className="toast"><CircleCheck size={20} /><span>{toast.message}</span><button className="icon-button" type="button" aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={16} /></button></div>}
      </div>
    </>
  )
}
