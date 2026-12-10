import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowUpRight, Bell, CalendarDays, ChevronDown, ChevronsUpDown, GraduationCap, Menu, Moon, Sun,
  PanelLeftClose, PanelLeftOpen, Search, X,
} from 'lucide-react'
import { navigation } from '../data/modules'
import { formatDate, upcomingExams } from '../utils/records'

const links = navigation.flatMap((group) => group.links)

export default function Layout({ records }) {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme)
  const [railTip, setRailTip] = useState(null)
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [popover, setPopover] = useState('')
  const [query, setQuery] = useState('')
  const [seen, setSeen] = useState(false)
  const sidebar = useRef(null)
  const mobileToggle = useRef(null)
  const mobileClose = useRef(null)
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
        setRailTip(null)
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

  useEffect(() => {
    if (!mobileOpen) return
    const desktop = window.matchMedia('(min-width: 851px)')
    const closeOnDesktop = (event) => { if (event.matches) setMobileOpen(false) }
    desktop.addEventListener('change', closeOnDesktop)
    mobileClose.current?.focus()
    return () => {
      desktop.removeEventListener('change', closeOnDesktop)
      mobileToggle.current?.focus()
    }
  }, [mobileOpen])

  function keepFocusInSidebar(event) {
    if (!mobileOpen || event.key !== 'Tab') return
    const first = sidebar.current.querySelector('.brand')
    const last = mobileClose.current
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    document.querySelector('meta[name="theme-color"]').content = next === 'dark' ? '#0B0F19' : '#f6f7fb'
    setTheme(next)
    try { localStorage.setItem('campus-desk-theme', next) } catch { /* Theme is still applied for this visit. */ }
  }

  function showRailTip(event, title) {
    if (!collapsed || !window.matchMedia('(min-width: 851px)').matches) return
    const bounds = event.currentTarget.getBoundingClientRect()
    setRailTip({ title, top: bounds.top + bounds.height / 2 })
  }

  function closeNavigation() {
    setRailTip(null)
    setMobileOpen(false)
    setPopover('')
    setQuery('')
  }

  return (
    <div className={'app-shell' + (collapsed ? ' rail-collapsed' : '') + (mobileOpen ? ' mobile-nav-open' : '')}>
      <button type="button" className="mobile-overlay" aria-hidden="true" tabIndex={-1} onClick={() => setMobileOpen(false)} />
      <aside ref={sidebar} id="campus-sidebar" className={'sidebar' + (mobileOpen ? ' sidebar-open' : '')}
        role={mobileOpen ? 'dialog' : undefined} aria-modal={mobileOpen || undefined} aria-label="Campus navigation" onKeyDown={keepFocusInSidebar}>
        <div className="sidebar-header">
          <Link className="brand" to="/" onClick={closeNavigation} aria-label="Campus Desk overview">
            <span className="brand-mark"><GraduationCap size={23} strokeWidth={1.85} /></span>
            <span className="brand-copy"><strong>Campus<span>Desk</span></strong><small>College administration</small></span>
          </Link>
          <button className="icon-button desktop-collapse" type="button" onClick={() => { setRailTip(null); setCollapsed((value) => !value) }}
            aria-controls="campus-sidebar" aria-expanded={!collapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>
        <nav aria-label="Main navigation" className="sidebar-nav" onScroll={() => setRailTip(null)}>
          {navigation.map((group) => (
            <div className="nav-group" key={group.title}>
              <div className="nav-caption">{group.title}</div>
              {group.links.map(({ key, title, path, icon: Icon }) => (
                <NavLink end={path === '/'} aria-label={title} key={key} to={path} onClick={closeNavigation}
                  onMouseEnter={(event) => showRailTip(event, title)} onMouseLeave={() => setRailTip(null)}
                  onFocus={(event) => showRailTip(event, title)} onBlur={() => setRailTip(null)}
                  className={({ isActive }) => 'nav-link' + (isActive ? ' nav-active' : '')}>
                  <Icon size={17} strokeWidth={1.8} /><span>{title}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button ref={mobileClose} className="nav-link mobile-close" type="button" onClick={() => setMobileOpen(false)}>
            <X size={17} /><span>Close navigation</span>
          </button>
        </div>
      </aside>
      {collapsed && railTip && <span aria-hidden="true" className="rail-tooltip" style={{ top: railTip.top }}>{railTip.title}</span>}

      <div className="app-body" inert={mobileOpen}>
        <header className="topbar">
          <div className="header-location">
            <button ref={mobileToggle} className="icon-button mobile-menu" type="button" aria-label="Open navigation" aria-controls="campus-sidebar" aria-expanded={mobileOpen} onClick={() => setMobileOpen(!mobileOpen)}><Menu size={21} /></button>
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
                <input ref={search} aria-label="Find a page" placeholder="Find a page" value={query}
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
            <button type="button" className="icon-button theme-toggle" onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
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
