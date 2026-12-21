import { apiBaseUrl, apiTimeout } from '../config/api.js'

export async function request(endpoint, { method = 'GET', body, token, csrf, version, signal, baseUrl = apiBaseUrl, timeout = apiTimeout } = {}) {
  if (!baseUrl) throw new Error('Backend mode requires VITE_API_BASE_URL. Set it and rebuild the app.')
  const url = new URL(baseUrl + endpoint)
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Configure an HTTP or HTTPS backend URL without credentials.')
  }
  if (url.protocol === 'http:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    throw new Error('Use HTTPS for the deployed backend.')
  }
  const deadline = AbortSignal.timeout(timeout)
  const headers = new Headers({ Accept: 'application/json' })
  const multipart = body instanceof FormData
  if (body !== undefined && !multipart) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', 'Bearer ' + token)
  if (version) headers.set('If-Match', '"' + version + '"')
  if (csrf) headers.set('X-CSRFToken', csrf)
  try {
    const response = await fetch(url, {
      method, headers, signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
      body: body === undefined || multipart ? body : JSON.stringify(body),
      credentials: 'include', cache: 'no-store', redirect: 'error',
    })
    if (!response.ok) {
      const messages = {
        401: 'Access requires a valid backend session. Sign in through your institution and retry.',
        403: 'Your account does not have permission for this operation.',
        404: 'The requested backend endpoint or record was not found.',
        409: 'The records changed on the server. Reload the page and try again.',
        422: 'The backend rejected these details. Check the form and try again.',
        429: 'Too many requests. Wait a moment and try again.',
      }
      const payload = await response.json().catch(() => null)
      const fields = response.status === 400 && payload && Object.entries(payload)
        .filter(([, errors]) => Array.isArray(errors) && errors.every((item) => typeof item === 'string'))
        .map(([field, errors]) => field + ' — ' + errors.join(' ')).join(' ')
      const detail = typeof payload?.detail === 'string' ? payload.detail : fields || undefined
      const failure = new Error(detail ?? messages[response.status] ?? 'The backend could not complete the request (HTTP ' + response.status + ').')
      failure.status = response.status
      if (fields) failure.fields = Object.fromEntries(Object.entries(payload)
        .filter(([, errors]) => Array.isArray(errors)).map(([key, errors]) => [key, errors.join(' ')]))
      throw failure
    }
    if (response.status === 204) return null
    try {
      return await response.json()
    } catch (error) {
      if (error instanceof SyntaxError) throw new Error('The backend returned invalid JSON.')
      throw error
    }
  } catch (error) {
    if (signal?.aborted) throw error
    if (deadline.aborted) throw new Error('The backend took too long to respond. Check the connection and try again.')
    if (error instanceof TypeError) {
      const failure = new Error('Could not reach the backend. Check your connection, API URL, and the backend CORS settings.')
      failure.code = 'API_UNREACHABLE'
      throw failure
    }
    throw error
  }
}
