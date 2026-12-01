// Sunir Sunir - Iteration 2 regression coverage for business-rule boundaries.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ROLES, canTransition, canReviewLog, validHours, validDateOrder,
  needsReturnComment, publishedOpportunityIssue, calculatePlacementProgress,
} from '../lib/rules.js'

const date = (day) => `${day}T00:00:00.000Z`
const schedule = { startDate: date('2027-01-01'), endDate: date('2027-01-10'), requiredHours: 100 }
const calculate = (day, hours) => calculatePlacementProgress({ ...schedule, approvedHours: hours, asOfDate: date(day) })
const orgId = 'host-1'
const activeMentor = { id: 'mentor-1', role: ROLES.MENTOR, organizationId: orgId, isActive: true }
const published = { status: 'PUBLISHED', organizationId: orgId, totalHours: 100,
  startDate: date('2027-01-01'), endDate: date('2027-03-01'), closingDate: date('2026-12-31') }

test('QA-UNIT-01: role identifiers match the backend API contract', () => {
  assert.deepEqual(Object.values(ROLES).sort(), ['STUDENT', 'ACADEMIC_SUPERVISOR', 'INDUSTRY_MENTOR', 'PLACEMENT_ADMIN'].sort())
})
test('QA-UNIT-02: student cannot skip application review steps', () => {
  for (const from of ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED']) assert.equal(canTransition(from, 'ACCEPTED'), false)
  assert.equal(canTransition('OFFERED', 'ACCEPTED'), true)
})
test('QA-UNIT-03: no transitions out of final application statuses', () => {
  for (const from of ['ACCEPTED', 'REJECTED', 'WITHDRAWN']) {
    for (const to of ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'OFFERED', 'ACCEPTED']) assert.equal(canTransition(from, to), false)
  }
})
test('QA-UNIT-04: draft must be submitted before administrator review', () => {
  assert.equal(canTransition('DRAFT', 'UNDER_REVIEW'), false)
  assert.equal(canTransition('DRAFT', 'SUBMITTED'), true)
})
test('QA-UNIT-05: published opportunity accepts an active host mentor', () => {
  assert.equal(publishedOpportunityIssue(published, activeMentor), null)
})
test('QA-UNIT-06: opportunity rejects a mentor from a different host', () => {
  assert.match(publishedOpportunityIssue(published, { ...activeMentor, organizationId: 'other-host' }), /belong/i)
})
test('QA-UNIT-07: opportunity rejects inactive and wrong-role mentors', () => {
  assert.match(publishedOpportunityIssue(published, { ...activeMentor, isActive: false }), /active/i)
  assert.match(publishedOpportunityIssue(published, { ...activeMentor, role: ROLES.STUDENT }), /industry mentor/i)
})
test('QA-UNIT-08: opportunity enforces hours boundary', () => {
  for (const hours of [0, -1, 10001, 2.5, null]) assert.ok(publishedOpportunityIssue({ ...published, totalHours: hours }, activeMentor))
  assert.equal(publishedOpportunityIssue({ ...published, totalHours: 1 }, activeMentor), null)
  assert.equal(publishedOpportunityIssue({ ...published, totalHours: 10000 }, activeMentor), null)
})
test('QA-UNIT-09: closing date cannot be after internship start', () => {
  assert.match(publishedOpportunityIssue({ ...published, closingDate: date('2027-01-02') }, activeMentor), /closing date/i)
  assert.equal(publishedOpportunityIssue({ ...published, closingDate: date('2027-01-01') }, activeMentor), null)
})
test('QA-UNIT-10: invalid opportunity dates fail publication', () => {
  assert.ok(publishedOpportunityIssue({ ...published, endDate: published.startDate }, activeMentor))
  assert.ok(publishedOpportunityIssue({ ...published, startDate: 'not-a-date' }, activeMentor))
  assert.equal(validDateOrder('2027-01-10', '2027-01-11'), true)
})
test('QA-UNIT-11: only assigned mentor can review pending hours', () => {
  assert.equal(canReviewLog('mentor-1', { mentorId: 'mentor-1' }, 'PENDING'), true)
  assert.equal(canReviewLog('mentor-2', { mentorId: 'mentor-1' }, 'PENDING'), false)
  assert.equal(canReviewLog('mentor-1', { mentorId: 'mentor-1' }, 'APPROVED'), false)
  assert.equal(canReviewLog('mentor-1', { mentorId: 'mentor-1' }, 'RETURNED'), false)
})
test('QA-UNIT-12: returning logbook hours requires meaningful feedback', () => {
  assert.equal(needsReturnComment('RETURNED', '   '), false)
  assert.equal(needsReturnComment('RETURNED', 'Please add the activity performed.'), true)
  assert.equal(needsReturnComment('APPROVED', ''), true)
})
test('QA-UNIT-13: hour entry rejects NaN, infinity and out-of-range values', () => {
  for (const hours of [NaN, Infinity, -Infinity, -2, 0.49, 10.01, '8']) assert.equal(validHours(hours), false)
  for (const hours of [0.5, 8, 10]) assert.equal(validHours(hours), true)
})
test('QA-UNIT-14: future placement is NOT_STARTED', () => {
  const result = calculate('2026-12-31', 0)
  assert.equal(result.progressStatus, 'NOT_STARTED')
  assert.equal(result.expectedHours, 0)
})
test('QA-UNIT-15: first internship day counts toward expected hours', () => {
  const result = calculate('2027-01-01', 10)
  assert.equal(result.expectedHours, 10)
  assert.equal(result.progressStatus, 'ON_TRACK')
})
test('QA-UNIT-16: exact expected hours is ON_TRACK', () => {
  assert.equal(calculate('2027-01-05', 50).progressStatus, 'ON_TRACK')
})
test('QA-UNIT-17: below expected approved hours is AT_RISK', () => {
  assert.equal(calculate('2027-01-05', 49).progressStatus, 'AT_RISK')
})
test('QA-UNIT-18: last date is not overdue, next day is overdue', () => {
  assert.equal(calculate('2027-01-10', 99).progressStatus, 'AT_RISK')
  assert.equal(calculate('2027-01-11', 99).progressStatus, 'OVERDUE')
})
test('QA-UNIT-19: completion takes precedence over time-based risk', () => {
  assert.equal(calculate('2027-01-11', 100).progressStatus, 'COMPLETED')
  assert.equal(calculate('2027-01-05', 100).progressStatus, 'COMPLETED')
})
test('QA-UNIT-20: expected and approved hours are returned for display', () => {
  assert.deepEqual(calculate('2027-01-05', 50), {
    requiredHours: 100, approvedHours: 50, expectedHours: 50, progressStatus: 'ON_TRACK', asOfDate: '2027-01-05',
  })
})
test('QA-UNIT-21: invalid progress inputs fail explicitly', () => {
  assert.throws(() => calculatePlacementProgress({ ...schedule, approvedHours: -1 }), /Invalid/)
  assert.throws(() => calculatePlacementProgress({ ...schedule, requiredHours: 0 }), /Invalid/)
  assert.throws(() => calculatePlacementProgress({ ...schedule, startDate: 'not-date' }), /Invalid/)
})
test('QA-UNIT-22: progress is calculated from UTC calendar dates', () => {
  const result = calculatePlacementProgress({ ...schedule, approvedHours: 20, asOfDate: '2027-01-02T23:59:00Z' })
  assert.equal(result.expectedHours, 20)
  assert.equal(result.asOfDate, '2027-01-02')
})
