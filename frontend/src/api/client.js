// Session-specific CSRF tokens remain in memory; the backend owns the HttpOnly cookie.
let csrfToken = null

export function setCsrfToken(token) { csrfToken = token || null }

export async function request(path, { method = 'GET', body, signal } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (!['GET', 'HEAD'].includes(method.toUpperCase())) {
    if (csrfToken && !path.startsWith('/auth/')) headers['x-csrf-token'] = csrfToken
    if (csrfToken && path === '/auth/logout') headers['x-csrf-token'] = csrfToken
  }
  let response
  try {
    response = await fetch(`/api${path}`, {
      method, headers, credentials: 'include', signal,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('Cannot reach SIIPMS backend. Check that it is running on localhost:5000.')
  }
  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const problem = payload?.error || payload?.message || `Request failed (${response.status})`
    const error = new Error(problem)
    error.status = response.status
    throw error
  }
  return payload
}

export async function login(email, password) {
  const session = await request('/auth/login', { method: 'POST', body: { email, password } })
  setCsrfToken(session.csrfToken)
  return session.user
}
export async function restoreSession() {
  const session = await request('/auth/me')
  setCsrfToken(session.csrfToken)
  return session.user
}
export async function logout() {
  try { await request('/auth/logout', { method: 'POST' }) }
  finally { setCsrfToken(null) }
}
