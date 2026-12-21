import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Bell, CalendarDays, ChevronDown, ChevronRight, Globe2, Menu, PanelLeftClose, PanelLeftOpen, Search, X } from 'lucide-react'
import { navigation } from '../data/modules'
import { formatDate, upcomingExams } from '../utils/records'
import Brand from './Brand'
import CommandPalette from './CommandPalette'
import { ThemeSelector } from './Theme'
import { personalWorkspace } from '../config/api'
import { getUser, signOut } from '../services/authSession'

const pages = [
  ...navigation.flatMap(({ title, links }) => links.map((link) => ({ ...link, group: title }))),
  { path: '/', title: 'CampusDesk home', group: 'Public site', icon: Globe2 },
]
const sidebarKey = 'campus-desk-sidebar-collapsed'

function wasCollapsed() {
  try { return localStorage.getItem(sidebarKey) === 'true' } catch { return false }
}

export default function Layout({ records, context }) {
  const [collapsed, setCollapsed] = useState(wasCollapsed)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [railTip, setRailTip] = useState(null)
  const [popover, setPopover] = useState('')
  const [commandOpen, setCommandOpen] = useState(false)
  const [seenExams, setSeenExams] = useState('')
  const [logoutError, setLogoutError] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const sidebar = useRef(null)
  const toolbar = useRef(null)
  const mobileToggle = useRef(null)
  const mobileClose = useRef(null)
  const searchToggle = useRef(null)
  const commandOrigin = useRef(null)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const profile = personalWorkspace ? getUser() : null
  const role = profile?.is_superuser ? 'Superadmin' : 'Administrator'
  const current = pages.find(({ path }) => path === pathname)
  const exams = upcomingExams(personalWorkspace ? {
    ...records,
    examinations: records.examinations.map((row) => ({ ...row, date: row.exam_date })),
  } : records).slice(0, 3)
  const examSignature = exams.map(({ id, date }) => id + date).join('|')
  const mac = /Mac|iPhone|iPad/.test(navigator.platform)

  useEffect(() => {
    function handlePointer(event) {
      if (!toolbar.current?.contains(event.target)) setPopover('')
    }
    function handleKey(event) {
      if (event.defaultPrevented || document.querySelector('dialog[open]')) return
      if (event.key === 'Escape') {
        setRailTip(null)
        setPopover('')
        setMobileOpen(false)
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !mobileOpen) {
        event.preventDefault()
        commandOrigin.current = document.activeElement
        setPopover('')
        setCommandOpen(true)
      }
    }
    document.addEventListener('pointerdown', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('pointerdown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [mobileOpen])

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

  function closeNavigation() {
    setRailTip(null)
    setMobileOpen(false)
    setPopover('')
  }

  function toggleSidebar() {
    setRailTip(null)
    setCollapsed(!collapsed)
    try { localStorage.setItem(sidebarKey, String(!collapsed)) } catch { /* Apply for this visit. */ }
  }

  function showRailTip(event, title) {
    if (!collapsed || !window.matchMedia('(min-width: 851px)').matches) return
    const bounds = event.currentTarget.getBoundingClientRect()
    setRailTip({ title, top: bounds.top + bounds.height / 2 })
  }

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

  function closeCommand() {
    setCommandOpen(false)
    requestAnimationFrame(() => {
      const target = commandOrigin.current
      if (target?.isConnected && target !== document.body) target.focus()
      else searchToggle.current?.focus()
    })
  }

  return <div className={'app-shell' + (collapsed ? ' rail-collapsed' : '') + (mobileOpen ? ' mobile-nav-open' : '')}>
    <button type="button" className="mobile-overlay" aria-hidden="true" tabIndex={-1} onClick={() => setMobileOpen(false)} />
    <aside ref={sidebar} id="campus-sidebar" className={'sidebar' + (mobileOpen ? ' sidebar-open' : '')}
      role={mobileOpen ? 'dialog' : undefined} aria-modal={mobileOpen || undefined} aria-label="Campus navigation" onKeyDown={keepFocusInSidebar}>
      <div className="sidebar-header">
        <Brand to="/dashboard" onClick={closeNavigation} />
        <button className="icon-button desktop-collapse" type="button" onClick={toggleSidebar} aria-controls="campus-sidebar"
          aria-expanded={!collapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>
      <nav aria-label="Main navigation" className="sidebar-nav" tabIndex={0} onScroll={() => setRailTip(null)}>
        {navigation.map((group) => <div className="nav-group" key={group.title}>
          <div className="nav-caption">{group.title}</div>
          {group.links.map(({ title, path, icon: Icon }) => <NavLink end aria-label={title} key={path} to={path} onClick={closeNavigation}
            onMouseEnter={(event) => showRailTip(event, title)} onMouseLeave={() => setRailTip(null)} onFocus={(event) => showRailTip(event, title)} onBlur={() => setRailTip(null)}
            className={({ isActive }) => 'nav-link' + (isActive ? ' nav-active' : '')}>
            <Icon size={17} strokeWidth={1.8} /><span>{title}</span>
          </NavLink>)}
        </div>)}
      </nav>
      <div className="sidebar-footer">
        <Link className="nav-link sidebar-home" to="/" onClick={closeNavigation} onMouseEnter={(event) => showRailTip(event, 'Visit landing page')}
          onMouseLeave={() => setRailTip(null)} onFocus={(event) => showRailTip(event, 'Visit landing page')} onBlur={() => setRailTip(null)} aria-label="Visit landing page">
          <Globe2 size={16} /><span>Visit landing page</span><ArrowUpRight size={13} className="sidebar-external" />
        </Link>
        <button ref={mobileClose} className="nav-link mobile-close" type="button" onClick={() => setMobileOpen(false)}><X size={17} /><span>Close navigation</span></button>
      </div>
    </aside>
    {collapsed && railTip && <span aria-hidden="true" className="rail-tooltip" style={{ top: railTip.top }}>{railTip.title}</span>}

    <div className="app-body" inert={mobileOpen}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="topbar">
        <div className="header-location">
          <button ref={mobileToggle} type="button" className="icon-button mobile-menu" aria-label="Open navigation" aria-controls="campus-sidebar" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}><Menu size={21} /></button>
          <nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/dashboard">Workspace</Link><ChevronRight size={13} aria-hidden="true" /><strong aria-current="page">{current?.title ?? 'Page not found'}</strong></nav>
        </div>
        <div className="header-tools" ref={toolbar}>
          <button ref={searchToggle} className="top-search" type="button" aria-label="Open page search" aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K"
            onClick={() => { commandOrigin.current = searchToggle.current; setPopover(''); setCommandOpen(true) }}>
            <Search size={16} /><span>Search pages…</span><kbd>{mac ? '⌘ K' : 'Ctrl K'}</kbd>
          </button>
          <ThemeSelector />
          <div className="tool-anchor">
            <button type="button" className="icon-button bell-button" aria-label="Notifications" aria-expanded={popover === 'notifications'}
              onClick={() => { setPopover(popover === 'notifications' ? '' : 'notifications'); setSeenExams(examSignature) }}>
              <Bell size={19} />{examSignature && seenExams !== examSignature && <i />}
            </button>
            {popover === 'notifications' && <section className="popover notifications" aria-label="Examination reminders">
              <h2>Examination reminders</h2>
              {exams.length ? exams.map((exam) => <Link key={exam.id} to={'/examinations?q=' + encodeURIComponent(exam.name)} onClick={closeNavigation} className="notification-row">
                <span className="notification-icon"><CalendarDays size={16} /></span><span><strong>{exam.name}</strong><small>{formatDate(exam.date)}</small></span>
              </Link>) : <p className="popover-empty">No upcoming examinations.</p>}
            </section>}
          </div>
          <div className="tool-anchor">
            <button type="button" className="profile-button" aria-label="Admin profile" aria-expanded={popover === 'profile'} onClick={() => setPopover(popover === 'profile' ? '' : 'profile')}>
              <span className="profile-avatar">AD</span><span className="profile-name"><strong>{profile?.name || 'Admin'}</strong><small>{role}</small></span><ChevronDown size={14} className="profile-chevron" />
            </button>
            {popover === 'profile' && <section className="popover profile-card" aria-label="Admin profile">
              <h2>Admin profile</h2><p>Workspace role <strong>{role}</strong></p>
              <Link to="/" onClick={closeNavigation} className="notification-row"><Globe2 size={16} /> CampusDesk home <ArrowUpRight size={14} /></Link>
              {personalWorkspace && <button className="button button-secondary" disabled={signingOut} onClick={async () => {
                setSigningOut(true)
                setLogoutError('')
                try { await signOut() } catch (failure) { setLogoutError(failure.message) }
                finally { setSigningOut(false) }
              }}>Sign out</button>}
              {logoutError && <p role="alert">{logoutError}</p>}
            </section>}
          </div>
        </div>
      </header>
      <main className="main-content" id="main-content" tabIndex={-1}><Outlet context={context} /></main>
    </div>
    {commandOpen && <CommandPalette pages={pages} onClose={closeCommand} onSelect={(path) => { closeCommand(); navigate(path) }} />}
  </div>
}
