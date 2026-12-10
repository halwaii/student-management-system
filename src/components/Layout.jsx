import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowUpRight, Bell, CalendarDays, ChevronDown, ChevronsUpDown, GraduationCap, Menu,
  PanelLeftClose, PanelLeftOpen, Search, X,
} from 'lucide-react'
import { navigation } from '../data/modules'
import { formatDate, upcomingExams } from '../utils/records'

const links = navigation.flatMap((group) => group.links)

export default function Layout({ records }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [popover, setPopover] = useState('')
  const [query, setQuery] = useState('')
  const [seen, setSeen] = useState(false)
  const toolbar = useRef(null)
  const search = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()
  const current = links.find((link) => link.path === location.pathname) ?? links[0]
  const exams = upcomingExams(records).slice(0, 3)
  const matches = links.filter((link) => link.title.toLowerCase().includes(query.trim().toLowerCase()))

  useEffect(() => {
    function handlePointer(event) {
      if (!toolbar.current?.contains(event.target)) setPopover('')
    }
    function handleKey(event) {
      if (event.key === 'Escape') {
        setPopover('')
        setMobileOpen(false)
        search.current?.blur()
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        search.current?.focus()
      }
    }
    document.addEventListener('pointerdown', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('pointerdown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [])

  function closeNavigation() {
    setMobileOpen(false)
    setPopover('')
    setQuery('')
  }

  return (
    <div className={collapsed ? 'app-shell rail-collapsed' : 'app-shell'}>
      {mobileOpen && <button type="button" className="mobile-overlay" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={'sidebar' + (mobileOpen ? ' sidebar-open' : '')}>
        <Link className="brand" to="/" onClick={closeNavigation} aria-label="Campus Desk overview">
          <span className="brand-mark"><GraduationCap size={23} strokeWidth={1.85} /></span>
          <span className="brand-copy"><strong>Campus<span>Desk</span></strong><small>College administration</small></span>
        </Link>
        <nav aria-label="Main navigation" className="sidebar-nav">
          {navigation.map((group) => (
            <div className="nav-group" key={group.title}>
              <div className="nav-caption">{group.title}</div>
              {group.links.map(({ key, title, path, icon: Icon }) => (
                <NavLink end={path === '/'} title={title} aria-label={title} key={key} to={path} onClick={closeNavigation}
                  className={({ isActive }) => 'nav-link' + (isActive ? ' nav-active' : '')}>
                  <Icon size={17} strokeWidth={1.8} /><span>{title}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button className="nav-link desktop-collapse" type="button" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            <span>Collapse sidebar</span>
          </button>
          <button className="nav-link mobile-close" type="button" onClick={() => setMobileOpen(false)}>
            <X size={17} /><span>Close navigation</span>
          </button>
        </div>
      </aside>

      <div className="app-body">
        <header className="topbar">
          <div className="header-location">
            <button className="icon-button mobile-menu" type="button" aria-label="Open navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(!mobileOpen)}><Menu size={21} /></button>
            <span className="breadcrumb"><span>Administration</span><span className="breadcrumb-slash">/</span><strong>{current.title}</strong></span>
          </div>
          <div className="header-tools" ref={toolbar}>
            <div className="search-anchor">
              <form className="top-search" role="search" onSubmit={(event) => {
                event.preventDefault()
                if (matches.length) {
                  navigate(matches[0].path)
                  closeNavigation()
                  search.current?.blur()
                }
              }}>
                <Search size={16} />
                <input ref={search} aria-label="Find a page" placeholder="Search pages?" value={query}
                  onFocus={() => setPopover('search')} onChange={(event) => { setQuery(event.target.value); setPopover('search') }} />
                <kbd>Ctrl K</kbd>
              </form>
              {popover === 'search' && (
                <div className="popover search-results">
                  <p className="popover-caption">Go to page</p>
                  {matches.length ? matches.map(({ path, title, icon: Icon }) => (
                    <Link className="search-result" to={path} key={path} onClick={closeNavigation}><Icon size={16} />{title}<ArrowUpRight size={14} /></Link>
                  )) : <p className="popover-empty">No pages match your search.</p>}
                </div>
              )}
            </div>
            <div className="relative">
              <button type="button" className="icon-button bell-button" aria-label="Notifications" aria-expanded={popover === 'notifications'}
                onClick={() => { setPopover(popover === 'notifications' ? '' : 'notifications'); setSeen(true) }}>
                <Bell size={19} />{!seen && exams.length > 0 && <i />}
              </button>
              {popover === 'notifications' && (
                <section className="popover notifications">
                  <h2>Examination reminders</h2>
                  {exams.length ? exams.map((exam) => (
                    <Link key={exam.id} to={'/examinations?q=' + encodeURIComponent(exam.name)} onClick={closeNavigation} className="notification-row">
                      <span className="notification-icon"><CalendarDays size={16} /></span><span><strong>{exam.name}</strong><small>{formatDate(exam.date)}</small></span>
                    </Link>
                  )) : <p className="popover-empty">No upcoming examinations.</p>}
                </section>
              )}
            </div>
            <div className="profile-anchor">
              <button type="button" className="profile-button" aria-label="Admin profile" aria-expanded={popover === 'profile'}
                onClick={() => setPopover(popover === 'profile' ? '' : 'profile')}>
                <span className="profile-avatar">AD</span>
                <span className="profile-name"><strong>Admin</strong><small>Administrator</small></span>
                <ChevronDown size={14} className="profile-chevron" />
              </button>
              {popover === 'profile' && <section className="popover profile-card"><h2>Admin profile</h2><p><ChevronsUpDown size={16} /> Role <strong>Administrator</strong></p></section>}
            </div>
          </div>
        </header>
        <main className="main-content" id="main-content"><Outlet /></main>
      </div>
    </div>
  )
}
