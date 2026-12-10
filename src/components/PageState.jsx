import { Component } from 'react'
import { Link, useNavigate } from 'react-router-dom'

export function PageState({ title, description, children, role }) {
  return <section className="page"><div className="panel p-6 sm:p-9">
    <div role={role}><h1 className="text-2xl font-bold">{title}</h1><p className="mt-2 text-sm text-[var(--muted)]">{description}</p></div>
    {children && <div className="mt-5 flex flex-wrap gap-2">{children}</div>}
  </div></section>
}

export function NotFound() {
  const navigate = useNavigate()
  return <PageState title="Page not found" description="This page may have moved, or the address may be incorrect.">
    <Link className="button button-primary" to="/dashboard">Return to dashboard</Link>
    <button type="button" className="button button-secondary" onClick={() => window.history.state?.idx > 0 ? navigate(-1) : navigate('/')}>Go back</button>
  </PageState>
}

export class AppErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <PageState role="alert" title="Campus Desk could not load" description="Reload the application to try again.">
      <button type="button" className="button button-primary" onClick={() => window.location.reload()}>Reload application</button>
    </PageState>
  }
}
