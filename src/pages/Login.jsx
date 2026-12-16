import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import Brand from '../components/Brand'
import { apiBaseUrl, googleClientId, personalWorkspace } from '../config/api'
import { beginGoogleLogin, getUser, refreshSession, signIn, subscribe } from '../services/authSession'

let googleScript

function signInError(failure) {
  if (failure.code === 'API_UNREACHABLE' && import.meta.env.DEV) {
    return 'The sign-in server could not be reached at ' + apiBaseUrl +
      '. Check the Django terminal for startup errors, then try again.'
  }
  return failure.message
}

function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id)
  googleScript ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = () => {
      const identity = window.google?.accounts?.id
      if (identity) resolve(identity)
      else reject(new Error('Google Sign-In could not load.'))
    }
    script.onerror = () => {
      script.remove()
      reject(new Error('Google Sign-In could not load. Check your connection and try again.'))
    }
    document.head.appendChild(script)
  }).catch((failure) => {
    googleScript = undefined
    throw failure
  })
  return googleScript
}

export default function Login() {
  const user = useSyncExternalStore(subscribe, getUser)
  const { state } = useLocation()
  const [checking, setChecking] = useState(user === undefined && Boolean(apiBaseUrl && googleClientId))
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [attempt, setAttempt] = useState(0)
  const button = useRef(null)
  const canSignIn = Boolean(apiBaseUrl && googleClientId)

  useEffect(() => {
    if (!checking) return
    let active = true
    refreshSession().catch((failure) => {
      if (active) setError(signInError(failure))
    }).finally(() => {
      if (active) setChecking(false)
    })
    return () => { active = false }
  }, [checking])

  useEffect(() => {
    if (user || checking || !canSignIn) return
    const container = button.current
    let active = true
    async function mountButton() {
      try {
        const [identity, nonce] = await Promise.all([loadGoogle(), beginGoogleLogin()])
        if (!active) return
        identity.initialize({
          client_id: googleClientId,
          ux_mode: 'popup',
          nonce,
          callback: async ({ credential }) => {
            if (!active || !credential) return
            setBusy(true)
            setError('')
            setNotice('')
            try {
              await signIn(credential)
            } catch (failure) {
              if (active) setError(signInError(failure))
            } finally {
              if (active) setBusy(false)
            }
          },
        })
        identity.renderButton(container, {
          type: 'standard', theme: 'outline', size: 'large',
          click_listener: () => setNotice('Complete sign-in in the Google window. If you close it, you can try again.'),
        })
        setReady(true)
      } catch (failure) {
        if (active) setError(signInError(failure))
      }
    }
    mountButton()
    return () => { active = false; container.replaceChildren() }
  }, [attempt, canSignIn, checking, user])

  if (user) {
    const returnTo = state?.returnTo
    const workspace = typeof returnTo === 'string' && /^\/(?![\/\\])/.test(returnTo)
      ? returnTo : '/dashboard'
    return <Navigate to={personalWorkspace && user.is_staff ? workspace : '/account'} replace />
  }

  return <main className="page mx-auto max-w-xl py-12">
    <Brand to="/" />
    <section className="panel mt-6 p-6 sm:p-9">
      <h1 className="text-2xl font-bold">Sign in to CampusDesk</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">Use your Google account to access your account and student records.</p>
      <div ref={button} hidden={busy || checking} className="mt-6" />
      {!canSignIn && <p className="mt-4" role="status">Google Sign-In is awaiting application configuration.</p>}
      {canSignIn && (busy || checking || (!ready && !error)) &&
        <p role="status">{busy ? 'Signing in…' : checking ? 'Checking your session…' : 'Loading Google Sign-In…'}</p>}
      {notice && <p role="status" className="mt-3 text-sm">{notice}</p>}
      {error && <p role="alert" className="mt-3 text-sm">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {error && <button className="button button-secondary" type="button" disabled={busy} onClick={() => {
          setReady(false)
          setNotice('')
          setError('')
          setAttempt((value) => value + 1)
        }}>Try again</button>}
        <Link className="button button-secondary" to="/">Back to home</Link>
      </div>
    </section>
  </main>
}
