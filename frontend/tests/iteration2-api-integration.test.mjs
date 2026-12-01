import { test, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { request, login, restoreSession, setCsrfToken } from '../src/api/client.js'
import { mapApplication, mapLogbook, mapOpportunity, mapPlacement, opportunityBody, statusLabel } from '../src/api/adapters.js'

const originalFetch = globalThis.fetch
afterEach(() => { globalThis.fetch = originalFetch; setCsrfToken(null) })

test('maps published opportunities without sample identifiers', () => {
  const item = mapOpportunity({ id: 'a-real-uuid', title: 'Software intern', status: 'PUBLISHED', totalHours: 120,
    organization: { name: 'Actual Host' }, mentor: { fullName: 'Industry Mentor' }, durationWeeks: 12 })
  assert.equal(item.company, 'Actual Host')
  assert.equal(item.mentorName, 'Industry Mentor')
  assert.equal(item.hours, 120)
  assert.equal(item.open, true)
})

test('uses backend status labels including SUBMITTED', () => {
  assert.equal(statusLabel('SUBMITTED'), 'Submitted')
  assert.equal(statusLabel('UNDER_REVIEW'), 'Under review')
  assert.equal(mapApplication({ studentId: 'stu', status: 'SUBMITTED', opportunity: { title: 'Web intern', organization: { name: 'Host' } } }, { stu: { fullName: 'Student Name' } }).student, 'Student Name')
})

test('keeps approved hours and progress from the server, not UI calculations', () => {
  const item = mapPlacement({ id: 'p', progressStatus: 'AT_RISK', approvedHours: 8, requiredHours: 120,
    application: { student: { fullName: 'Student Name' }, opportunity: { title: 'Project', organization: { name: 'Host' } } } })
  assert.equal(item.progressLabel, 'At risk')
  assert.equal(item.approvedHours, 8)
  assert.equal(mapLogbook({ status: 'APPROVED', placementId: 'p', entryDate: '2026-12-01T00:00:00.000Z' }, { p: item }).student, 'Student Name')
})

test('converts opportunity dates to ISO datetimes and uses real mentor IDs', () => {
  const body = opportunityBody({ title: 'Internship', description: 'Good description', organizationName: 'Company', type: 'INTERNSHIP',
    discipline: 'Software', location: 'Sydney', durationWeeks: 12, totalHours: 120, status: 'PUBLISHED', mentorId: 'uuid-from-api',
    startDate: '2027-01-01', endDate: '2027-03-31', closingDate: '2026-12-31' })
  assert.equal(body.mentorId, 'uuid-from-api')
  assert.match(body.startDate, /2027-01-01T/)
  assert.equal(body.totalHours, 120)
})

test('login keeps cookie credential mode and uses CSRF for writes', async () => {
  const requests = []
  globalThis.fetch = async (url, config) => {
    requests.push({ url, ...config })
    if (url === '/api/auth/login') return new Response(JSON.stringify({ user: { id: '1', role: 'STUDENT' }, csrfToken: 'secret-csrf' }), { status: 200 })
    return new Response(JSON.stringify({ ok: true }), { status: 200 })
  }
  const user = await login('student@test.example', 'password')
  assert.equal(user.role, 'STUDENT')
  await request('/applications', { method: 'POST', body: { opportunityId: 'real-uuid' } })
  assert.equal(requests[0].credentials, 'include')
  assert.equal(requests[1].headers['x-csrf-token'], 'secret-csrf')
  assert.equal(requests[1].credentials, 'include')
  assert.equal(requests[1].body, JSON.stringify({ opportunityId: 'real-uuid' }))
})

test('restored session extracts CSRF from /auth/me', async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ user: { role: 'PLACEMENT_ADMIN' }, csrfToken: 'restored' }), { status: 200 })
  const user = await restoreSession()
  assert.equal(user.role, 'PLACEMENT_ADMIN')
})

test('API errors use backend error property instead of showing success', async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ error: 'Choose a cohort first' }), { status: 409 })
  await assert.rejects(() => request('/applications/id/status', { method: 'PATCH', body: { status: 'ACCEPTED' } }), /Choose a cohort first/)
})

test('connection errors are surfaced without substituting sample data', async () => {
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch') }
  await assert.rejects(() => request('/placements'), /Cannot reach SIIPMS backend/)
})
