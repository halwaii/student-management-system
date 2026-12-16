import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { CircleCheck, X } from 'lucide-react'
import { Link, Navigate, Route, Routes, useLocation, useOutletContext } from 'react-router-dom'
import { NotFound, PageState } from './components/PageState'
import { ThemeProvider } from './components/Theme'
import Layout from './components/Layout'
import { modules } from './data/modules'
import { useRecords } from './hooks/useRecords'
import Management from './pages/Management'
import { personalWorkspace } from './config/api'
import { campusModules } from './data/campusModules'
import { getUser, subscribe } from './services/authSession'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Landing = lazy(() => import('./pages/Landing'))
const Login = lazy(() => import('./pages/Login'))
const Account = lazy(() => import('./pages/Account'))

function Workspace() {
  const { records, loading, error, retry, save, remove } = useRecords()
  const [toast, setToast] = useState(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3900)
    return () => window.clearTimeout(timer)
  }, [toast])

  function notify(message) {
    setToast({ message })
  }

  const state = loading
    ? <PageState role="status" title="Loading records" description="Getting campus records." />
    : error && <PageState role="alert" title="Records could not load" description={error}><button className="button button-primary" type="button" onClick={retry}>Try again</button></PageState>

  return <>
    <Layout records={records} context={{ records, state, save, remove, notify }} />
    <div className="toast-region" aria-live="polite">
      <AnimatePresence initial={false}>
        {toast && <motion.div className="toast" initial={{ opacity: 0, y: reduced ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : 8 }} transition={{ duration: reduced ? 0 : .2 }}>
          <CircleCheck size={20} />
          <span>{toast.message}</span><button className="icon-button" type="button" aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={16} /></button>
        </motion.div>}
      </AnimatePresence>
    </div>
  </>
}

function WorkspacePage({ moduleKey }) {
  const { state, ...context } = useOutletContext()
  if (state) return state
  if (moduleKey) return <Management key={moduleKey} moduleKey={moduleKey} {...context} />
  if (!personalWorkspace) return <Dashboard records={context.records} />
  return <section className="page">
    <div className="page-heading"><h1>Campus records</h1></div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Object.entries(campusModules).map(([key, config]) => <Link key={key} to={'/' + key} className="panel p-4">
        <h2 className="font-semibold">{config.title}</h2><p>{context.records[key].length} records</p>
      </Link>)}
    </div>
  </section>
}

function WorkspaceGate() {
  const user = useSyncExternalStore(subscribe, getUser)
  const { pathname, search } = useLocation()
  if (!personalWorkspace) return <Workspace />
  if (!user) return <Navigate to="/login" state={{ returnTo: pathname + search }} replace />
  if (!user.is_staff) return <Navigate to="/account" replace />
  return <Workspace />
}

export default function App() {
  const { pathname } = useLocation()

  useEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: 'instant' })
    const pageTitles = { '/': 'Campus management', '/login': 'Sign in', '/account': 'My records', '/dashboard': 'Overview' }
    const title = pageTitles[pathname] ?? modules[pathname.slice(1)]?.title ?? 'Page not found'
    document.title = 'CampusDesk · ' + title
  }, [pathname])

  return <ThemeProvider>
    <Suspense fallback={<PageState role="status" title="Loading CampusDesk" />}>
      <Routes>
        <Route index element={<Landing />} />
        <Route path="login" element={<Login />} />
        <Route path="account" element={<Account />} />
        <Route element={<WorkspaceGate />}>
          <Route path="dashboard" element={<WorkspacePage />} />
          {Object.keys(modules).map((key) => <Route key={key} path={key} element={<WorkspacePage moduleKey={key} />} />)}
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  </ThemeProvider>
}
