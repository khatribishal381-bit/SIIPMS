/**
 * SIIPMS Iteration 2 API smoke test — uses only Node.js built-ins.
 * Run against a local DEVELOPMENT backend with QA_ADMIN_EMAIL and QA_ADMIN_PASSWORD.
 * Creates disposable organization, users, opportunity, application, placement and logbook rows.
 * Does not delete records. Never run against a production database.
 *
 * Command (PowerShell): node .\backend\scripts\verify-iteration2-api.mjs
 */
import { randomBytes } from 'node:crypto'

const base = (process.env.SIIPMS_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/api$/i.test(base)) {
  console.error('This verification script is restricted to localhost API endpoints.')
  process.exit(2)
}
const adminEmail = process.env.QA_ADMIN_EMAIL
const adminPassword = process.env.QA_ADMIN_PASSWORD
if (!adminEmail || !adminPassword) {
  console.error('Set QA_ADMIN_EMAIL and QA_ADMIN_PASSWORD in this PowerShell session before running.')
  process.exit(2)
}

const suffix = randomBytes(5).toString('hex')
const securePassword = () => randomBytes(32).toString('base64url')
const mentorPassword = securePassword()
const studentPassword = securePassword()
const mentorEmail = `qa-mentor-${suffix}@example.test`
const studentEmail = `qa-student-${suffix}@example.test`
const supervisorEmail = `qa-supervisor-${suffix}@example.test`
const orgName = `SIIPMS QA Host ${suffix}`
const isoDayOffset = days => {
  const now = new Date()
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days)).toISOString()
}
const startDate = isoDayOffset(-1)
const endDate = isoDayOffset(20)
let passed = 0
let failed = false

class Session {
  constructor() { this.cookie = ''; this.csrf = '' }
  async request(method, path, body, expectedStatus = 200) {
    const headers = { 'accept': 'application/json' }
    if (body !== undefined) headers['content-type'] = 'application/json'
    if (this.cookie) headers.cookie = this.cookie
    if (method !== 'GET' && this.csrf) headers['x-csrf-token'] = this.csrf
    let response
    try {
      response = await fetch(`${base}${path}`, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(12000),
      })
    } catch (error) {
      throw new Error(`Cannot reach ${base}${path}: ${error.cause?.message || error.message}`)
    }
    const cookie = response.headers.get('set-cookie')
    if (cookie?.startsWith('siipms_session=')) this.cookie = cookie.split(';', 1)[0]
    const raw = await response.text()
    let data
    try { data = raw ? JSON.parse(raw) : null } catch { data = null }
    if (response.status !== expectedStatus) {
      const safeMessage = data && typeof data.error === 'string' ? data.error.slice(0, 150) : 'Unexpected response'
      throw new Error(`${method} ${path}: expected HTTP ${expectedStatus}, got ${response.status}; ${safeMessage}`)
    }
    if (data?.csrfToken && typeof data.csrfToken === 'string') this.csrf = data.csrfToken
    return data
  }
}

const admin = new Session()
const student = new Session()
const mentor = new Session()
async function test(label, run) {
  try {
    const result = await run()
    passed += 1
    console.log(`[PASS] ${label}`)
    return result
  } catch (error) {
    console.error(`[FAIL] ${label}: ${error.message}`)
    failed = true
    throw error
  }
}
function check(condition, message) { if (!condition) throw new Error(message) }

async function main() {
  await test('Health endpoint works', async () => {
    const health = await new Session().request('GET', '/health')
    check(health?.status === 'ok', 'Unexpected health response')
  })
  await test('Administrator authenticates', async () => {
    const r = await admin.request('POST', '/auth/login', { email: adminEmail, password: adminPassword })
    check(r.user?.role === 'PLACEMENT_ADMIN', 'Admin role missing')
  })
  const org = await test('Admin creates host organization', async () => {
    return admin.request('POST', '/organizations', { name: orgName, industry: 'Information Technology' }, 201)
  })
  const mentorUser = await test('Admin creates host-linked industry mentor', async () => {
    return admin.request('POST', '/users', {
      fullName: 'QA Industry Mentor', email: mentorEmail, password: mentorPassword,
      role: 'INDUSTRY_MENTOR', organizationId: org.id,
    }, 201)
  })
  const supervisorUser = await test('Admin creates academic supervisor', async () => {
    return admin.request('POST', '/users', {
      fullName: 'QA Academic Supervisor', email: supervisorEmail, password: securePassword(),
      role: 'ACADEMIC_SUPERVISOR',
    }, 201)
  })
  const studentUser = await test('Student registers and receives a session', async () => {
    const r = await student.request('POST', '/auth/register', {
      fullName: 'QA Placement Student', email: studentEmail, password: studentPassword,
    }, 201)
    check(r.user?.role === 'STUDENT', 'Public registration did not create a student')
    return r.user
  })
  const cohort = await test('Admin creates cohort with supervisor', async () => {
    return admin.request('POST', '/cohorts', {
      name: `QA Software Cohort ${suffix}`, semester: 'Feedback 2026', supervisorId: supervisorUser.id,
    }, 201)
  })
  await test('Cannot publish opportunity without an industry mentor', async () => {
    const invalid = await admin.request('POST', '/opportunities', {
      title: 'QA Invalid Opportunity', description: 'A placement without an assigned industry mentor',
      organizationName: orgName, totalHours: 100, startDate, endDate, status: 'PUBLISHED',
    }, 400)
    check(Boolean(invalid?.error), 'Missing expected validation error')
  })
  const opportunity = await test('Admin publishes opportunity with mentor, hours, and dates', async () => {
    const r = await admin.request('POST', '/opportunities', {
      title: `QA Software Intern ${suffix}`,
      description: 'A local integration-test software internship placement.',
      organizationName: orgName, totalHours: 100, durationWeeks: 3, startDate, endDate,
      mentorId: mentorUser.id, status: 'PUBLISHED',
    }, 201)
    check(r.mentorId === mentorUser.id && r.totalHours === 100, 'Opportunity lost mentor or required hours')
    return r
  })
  await test('Student can view advertised opportunity', async () => {
    const result = await student.request('GET', '/opportunities')
    check(Array.isArray(result) && result.some(x => x.id === opportunity.id), 'Published opportunity absent')
  })
  const application = await test('Student creates application draft', async () => {
    return student.request('POST', '/applications', {
      opportunityId: opportunity.id,
      coverStatement: 'I am applying for this internship and can complete the required hours.',
    }, 201)
  })
  await test('Student submits application', async () => {
    const r = await student.request('POST', `/applications/${application.id}/submit`)
    check(r.status === 'SUBMITTED', 'Application not submitted')
  })
  for (const status of ['UNDER_REVIEW', 'SHORTLISTED', 'OFFERED']) {
    await test(`Admin moves application to ${status}`, async () => {
      const r = await admin.request('PATCH', `/applications/${application.id}/status`, { status })
      check(r.status === status, 'Status transition was not saved')
    })
  }
  await test('Acceptance without cohort assignment is rejected atomically', async () => {
    const r = await admin.request('PATCH', `/applications/${application.id}/status`, { status: 'ACCEPTED' }, 409)
    check(Boolean(r.error), 'Expected missing cohort error')
    const apps = await admin.request('GET', '/applications')
    const match = apps.find(x => x.id === application.id)
    check(match?.status === 'OFFERED' && !match?.placement, 'Acceptance partially changed the application')
  })
  await test('Admin assigns student to academic cohort', async () => {
    const r = await admin.request('POST', `/cohorts/${cohort.id}/students`, { studentId: studentUser.id })
    check(r.studentId === studentUser.id && r.cohortId === cohort.id, 'Incorrect cohort assignment')
  })
  const placement = await test('Acceptance automatically creates the placement', async () => {
    const r = await admin.request('PATCH', `/applications/${application.id}/status`, { status: 'ACCEPTED' })
    check(r.status === 'ACCEPTED', 'Application not accepted')
    check(r.placement?.id, 'Placement missing from accepted application response')
    check(r.placement.mentorId === mentorUser.id, 'Incorrect industry mentor')
    check(r.placement.supervisorId === supervisorUser.id, 'Incorrect academic supervisor')
    check(r.placement.requiredHours === 100, 'Required hours were not inherited')
    return r.placement
  })
  await test('Repeat acceptance cannot create a duplicate placement', async () => {
    await admin.request('PATCH', `/applications/${application.id}/status`, { status: 'ACCEPTED' }, 409)
    const apps = await admin.request('GET', '/applications')
    check(apps.find(x => x.id === application.id)?.placement?.id === placement.id, 'Placement changed unexpectedly')
  })
  await test('Routine manual allocation endpoint is retired (HTTP 410)', async () => {
    await admin.request('POST', '/placements', {}, 410)
  })
  await test('Student can see placement and calculated progress', async () => {
    const placements = await student.request('GET', '/placements')
    const p = placements.find(x => x.id === placement.id)
    check(p?.requiredHours === 100 && p?.mentor?.id === mentorUser.id, 'Student placement data incorrect')
    check(p?.expectedHours > 0 && p?.approvedHours === 0, 'Initial calculated hours incorrect')
    check(p?.progressStatus === 'AT_RISK', `Expected AT_RISK initially; got ${p?.progressStatus}`)
  })
  const log = await test('Student records 8 pending logbook hours', async () => {
    const r = await student.request('POST', '/logbooks', {
      placementId: placement.id, entryDate: isoDayOffset(0), hours: 8,
      activity: 'Reviewed software requirements and implemented integration tests.',
      reflection: 'Practised tracing the student placement workflow.',
    }, 201)
    check(r.status === 'PENDING', 'Log status not pending')
    return r
  })
  await test('Industry mentor logs in', async () => {
    const r = await mentor.request('POST', '/auth/login', { email: mentorEmail, password: mentorPassword })
    check(r.user?.id === mentorUser.id, 'Wrong mentor session')
  })
  await test('Assigned mentor approves the logbook entry', async () => {
    const r = await mentor.request('POST', `/logbooks/${log.id}/review`, {
      decision: 'APPROVED', comment: 'Approved test entry',
    })
    check(r.status === 'APPROVED', 'Logbook entry not approved')
  })
  await test('Only approved hours count toward progress', async () => {
    const placements = await student.request('GET', '/placements')
    const p = placements.find(x => x.id === placement.id)
    check(p?.approvedHours === 8, `Expected 8 approved hours; got ${p?.approvedHours}`)
    check(p?.progressStatus === 'AT_RISK', `Expected AT_RISK; got ${p?.progressStatus}`)
  })
  console.log(`\nALL ${passed} ITERATION 2 LIVE API CHECKS PASSED`)
  console.log('Temporary development records were created and have NOT been deleted.')
}

main().catch(() => {
  console.error(`\nSTOPPED: ${passed} checks passed before failure. Review the first error.`)
  process.exitCode = 1
})
