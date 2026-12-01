// Sunir Sunir - frontend API/session and mapping regression checks.
import test, { afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { request, login, logout, restoreSession, setCsrfToken } from '../src/api/client.js'
import { mapApplication, mapLogbook, mapOpportunity, mapPlacement, opportunityBody, logbookBody, statusLabel } from '../src/api/adapters.js'
import { toUiRole, BACKEND_ROLES } from '../src/api/roles.js'

const originalFetch = globalThis.fetch
afterEach(() => { globalThis.fetch = originalFetch; setCsrfToken(null) })
const response = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

test('QA-UI-01: every supported backend role maps to one portal', () => {
  const expected = { STUDENT: 'student', PLACEMENT_ADMIN: 'admin', INDUSTRY_MENTOR: 'mentor', ACADEMIC_SUPERVISOR: 'supervisor' }
  for (const [key, role] of Object.entries(expected)) assert.equal(toUiRole(key), role)
  assert.deepEqual(Object.values(BACKEND_ROLES).sort(), Object.keys(expected).sort())
})
test('QA-UI-02: unknown account role never maps to admin', () => {
  for (const role of ['SUPERADMIN', '', null, undefined]) assert.ok(toUiRole(role) !== 'admin')
})
test('QA-UI-03: opportunity mapping uses backend mentor and organisation', () => {
  const item = mapOpportunity({ id: 'uuid', title: 'Internship', status: 'DRAFT', totalHours: 160,
    mentor: { fullName: 'Industry User' }, organization: { name: 'Host Name' } })
  assert.equal(item.company, 'Host Name')
  assert.equal(item.mentorName, 'Industry User')
  assert.equal(item.open, false)
  assert.equal(item.hours, 160)
})
test('QA-UI-04: required mentor UUID and hour count are sent to backend', () => {
  const payload = opportunityBody({ title: 'Software Intern', description: 'Internship requirements',
    organizationName: 'Host Name', type: 'INTERNSHIP', totalHours: '160', mentorId: 'mentor-uuid',
    status: 'PUBLISHED', startDate: '2027-01-01', endDate: '2027-04-01', closingDate: '2026-12-30' })
  assert.equal(payload.mentorId, 'mentor-uuid')
  assert.equal(payload.totalHours, 160)
  assert.match(payload.startDate, /^2027-01-01T/)
})
test('QA-UI-05: server-derived placement status is not overwritten', () => {
  const placement = mapPlacement({ progressStatus: 'OVERDUE', approvedHours: 36, requiredHours: 120,
    application: { student: { fullName: 'Student User' }, opportunity: { title: 'Internship', organization: { name: 'Host' } } } })
  assert.equal(placement.progressLabel, 'Overdue')
  assert.equal(placement.approvedHours, 36)
  assert.equal(placement.student, 'Student User')
})
test('QA-UI-06: logbook input uses numeric hours and a full date', () => {
  const payload = logbookBody({ date: '2027-01-04', hours: '7.5', activity: 'Database maintenance', reflection: '' })
  assert.equal(payload.hours, 7.5)
  assert.match(payload.entryDate, /^2027-01-04T/)
})
test('QA-UI-07: status adapters preserve server decision', () => {
  assert.equal(statusLabel('RETURNED'), 'Returned')
  assert.equal(mapApplication({ status: 'OFFERED', opportunity: { title: 'Dev', organization: { name: 'Host' } } }).status, 'Offered')
  assert.equal(mapLogbook({ status: 'APPROVED', placementId: 'none' }).status, 'Approved')
})
test('QA-UI-08: writes send cookie credentials and CSRF after login', async () => {
  const calls = []
  globalThis.fetch = async (url, init) => {
    calls.push({ url, ...init })
    return url.endsWith('/auth/login') ? response({ csrfToken: 'qa-token', user: { role: 'STUDENT' } }) : response({ id: 'saved' })
  }
  await login('student@example.test', 'test-password')
  await request('/applications', { method: 'POST', body: { opportunityId: 'uuid' } })
  assert.equal(calls[1].credentials, 'include')
  assert.equal(calls[1].headers['x-csrf-token'], 'qa-token')
})
test('QA-UI-09: restored session supplies a CSRF token for later writes', async () => {
  const calls = []
  globalThis.fetch = async (url, init) => {
    calls.push({ url, ...init })
    return url.endsWith('/auth/me') ? response({ csrfToken: 'restored-token', user: { role: 'PLACEMENT_ADMIN' } }) : response({ ok: true })
  }
  await restoreSession()
  await request('/organizations', { method: 'POST', body: { name: 'New Host' } })
  assert.equal(calls[1].headers['x-csrf-token'], 'restored-token')
})
test('QA-UI-10: failed server call shows backend error', async () => {
  globalThis.fetch = async () => response({ error: 'Cohort must be assigned first' }, 409)
  await assert.rejects(() => request('/applications/1/status', { method: 'PATCH', body: { status: 'ACCEPTED' } }),
    error => error.status === 409 && /Cohort/.test(error.message))
})
test('QA-UI-11: network failure does not invent local sample records', async () => {
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch') }
  await assert.rejects(() => request('/placements'), /Cannot reach SIIPMS backend/)
})
test('QA-UI-12: logout clears the CSRF token, including on failed request', async () => {
  const calls = []
  globalThis.fetch = async (url, init) => {
    calls.push({ url, ...init })
    if (url.endsWith('/auth/login')) return response({ csrfToken: 'logout-token', user: { role: 'STUDENT' } })
    if (url.endsWith('/auth/logout')) return response({ error: 'Server unavailable' }, 500)
    return response({})
  }
  await login('student@example.test', 'test-password')
  await assert.rejects(() => logout(), /Server unavailable/)
  await request('/opportunities', { method: 'POST', body: { title: 'No token' } })
  assert.equal(calls[1].headers['x-csrf-token'], 'logout-token')
  assert.equal(calls[2].headers['x-csrf-token'], undefined)
})
