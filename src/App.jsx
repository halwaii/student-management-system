import { lazy, Suspense, useEffect, useState } from 'react'
import { CircleCheck, X } from 'lucide-react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { modules } from './data/modules'
import { useRecords } from './hooks/useRecords'
import Management from './pages/Management'

const Dashboard = lazy(() => import('./pages/Dashboard'))

export default function App() {
  const { records, save, remove } = useRecords()
  const [toast, setToast] = useState(null)

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 3600)
    return () => window.clearTimeout(timer)
  }, [toast])

  function notify(label, action) {
    setToast({ message: label[0].toUpperCase() + label.slice(1) + ' ' + action + ' successfully.' })
  }

  return (
    <>
      <Routes>
        <Route element={<Layout records={records} />}>
          <Route index element={<Suspense fallback={<p className="page">Loading dashboard?</p>}><Dashboard records={records} /></Suspense>} />
          {Object.keys(modules).map((key) => (
            <Route key={key} path={key} element={<Management key={key} moduleKey={key} records={records} save={save} remove={remove} notify={notify} />} />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <div className="toast-region" role="status" aria-live="polite">
        {toast && <div className="toast"><CircleCheck size={20} /><span>{toast.message}</span><button className="icon-button" type="button" aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={16} /></button></div>}
      </div>
    </>
  )
}
