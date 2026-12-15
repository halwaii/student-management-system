import { request } from './apiClient.js'

let accessToken
let csrfToken
let refreshInFlight
let loginSetup
let signingOut = false
let user
const listeners = new Set()

function setSession(session) {
  accessToken = session?.access
  user = session?.user ?? null
  for (const listener of listeners) listener()
}

export function getUser() {
  return user
}

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

async function browserSetup(forLogin = false) {
  const setup = await request('/auth/csrf/' + (forLogin ? '?login=1' : ''))
  csrfToken = setup.csrfToken
  return setup.nonce
}

export function beginGoogleLogin() {
  loginSetup ??= browserSetup(true).finally(() => { loginSetup = undefined })
  return loginSetup
}

function withSessionLock(operation) {
  return navigator.locks
    ? navigator.locks.request('campusdesk-session', operation)
    : operation()
}

export async function signIn(credential) {
  await withSessionLock(async () => {
    const session = await request('/auth/google/', {
      method: 'POST', body: { credential }, csrf: csrfToken,
    })
    setSession(session)
  })
}

export function refreshSession() {
  if (signingOut) return Promise.resolve()
  refreshInFlight ??= withSessionLock(async () => {
    if (signingOut) return
    if (!csrfToken) await browserSetup()
    try {
      const session = await request('/auth/token/refresh/', { method: 'POST', csrf: csrfToken })
      if (!signingOut) setSession(session)
    } catch (error) {
      if (error.status !== 401) throw error
      if (!signingOut) setSession(null)
    }
  }).finally(() => { refreshInFlight = undefined })
  return refreshInFlight
}

export async function signOut() {
  signingOut = true
  try {
    await refreshInFlight?.catch(() => {})
    await withSessionLock(async () => {
      // Fetch a fresh CSRF token in case another tab rotated the cookie.
      await browserSetup()
      await request('/auth/logout/', { method: 'POST', csrf: csrfToken })
      setSession(null)
    })
  } finally {
    signingOut = false
  }
}

export async function authenticatedRequest(endpoint, options) {
  const sentToken = accessToken
  try {
    return await request(endpoint, { ...options, token: sentToken })
  } catch (error) {
    if (error.status !== 401 || options?.signal?.aborted || signingOut) throw error
    if (sentToken === accessToken) await refreshSession()
    if (!accessToken) throw error
    return request(endpoint, { ...options, token: accessToken })
  }
}
