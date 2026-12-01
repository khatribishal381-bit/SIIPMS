import test from 'node:test'
import assert from 'node:assert/strict'
import { calculatePlacementProgress, publishedOpportunityIssue } from '../lib/rules.js'

const mentor = { id: 'mentor', isActive: true, role: 'INDUSTRY_MENTOR', organizationId: 'host-1' }
const opportunity = {
  organizationId: 'host-1', totalHours: 120,
  startDate: '2027-02-01T00:00:00.000Z', endDate: '2027-04-26T00:00:00.000Z',
}

test('published opportunity requires hours', () => {
  assert.match(publishedOpportunityIssue({ ...opportunity, totalHours: null }, mentor), /required hours/)
})
test('published opportunity requires a valid date range', () => {
  assert.match(publishedOpportunityIssue({ ...opportunity, endDate: '2027-01-31T00:00:00.000Z' }, mentor), /start date/)
})
test('published opportunity requires active host-linked mentor', () => {
  assert.match(publishedOpportunityIssue(opportunity, { ...mentor, organizationId: 'other' }), /host organization/)
  assert.match(publishedOpportunityIssue(opportunity, { ...mentor, isActive: false }), /active industry mentor/)
  assert.equal(publishedOpportunityIssue(opportunity, mentor), null)
})
test('application closing date cannot be after internship start', () => {
  assert.match(publishedOpportunityIssue({ ...opportunity, closingDate: '2027-02-02T00:00:00.000Z' }, mentor), /closing date/)
})
const base = { startDate: '2027-02-01T00:00:00Z', endDate: '2027-02-28T00:00:00Z', requiredHours: 40 }
test('a future internship is NOT_STARTED', () => {
  assert.equal(calculatePlacementProgress({ ...base, asOfDate: '2027-01-31', approvedHours: 0 }).progressStatus, 'NOT_STARTED')
})
test('weekly expected hours reflect inclusive calendar days', () => {
  const result = calculatePlacementProgress({ ...base, asOfDate: '2027-02-07', approvedHours: 10 })
  assert.equal(result.expectedHours, 10)
  assert.equal(result.progressStatus, 'ON_TRACK')
})
test('a student behind expected hours is AT_RISK', () => {
  assert.equal(calculatePlacementProgress({ ...base, asOfDate: '2027-02-14', approvedHours: 12 }).progressStatus, 'AT_RISK')
})
test('incomplete internship after deadline is OVERDUE', () => {
  assert.equal(calculatePlacementProgress({ ...base, asOfDate: '2027-03-01', approvedHours: 39 }).progressStatus, 'OVERDUE')
})
test('enough approved hours means COMPLETED', () => {
  assert.equal(calculatePlacementProgress({ ...base, asOfDate: '2027-02-20', approvedHours: 40 }).progressStatus, 'COMPLETED')
})
test('invalid dates and negative approved hours are rejected', () => {
  assert.throws(() => calculatePlacementProgress({ ...base, endDate: '2027-01-15', asOfDate: '2027-02-02' }))
  assert.throws(() => calculatePlacementProgress({ ...base, approvedHours: -1, asOfDate: '2027-02-02' }))
})
