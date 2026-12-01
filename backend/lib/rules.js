export const ROLES = Object.freeze({
  STUDENT: 'STUDENT',
  SUPERVISOR: 'ACADEMIC_SUPERVISOR',
  MENTOR: 'INDUSTRY_MENTOR',
  ADMIN: 'PLACEMENT_ADMIN',
})
export const statusSteps = Object.freeze({
  SUBMITTED: ['UNDER_REVIEW', 'WITHDRAWN'],
  UNDER_REVIEW: ['SHORTLISTED', 'REJECTED', 'WITHDRAWN'],
  SHORTLISTED: ['OFFERED', 'REJECTED', 'WITHDRAWN'],
  OFFERED: ['ACCEPTED', 'REJECTED', 'WITHDRAWN'],
  ACCEPTED: [], REJECTED: [], WITHDRAWN: [], DRAFT: ['SUBMITTED', 'WITHDRAWN'],
})
export function canTransition(from, to) { return Boolean(statusSteps[from]?.includes(to)) }
export function canReviewLog(mentorId, placement, status) {
  return mentorId === placement.mentorId && status === 'PENDING'
}
export function validHours(hours) { return Number.isFinite(hours) && hours >= 0.5 && hours <= 10 }
export function validDateOrder(start, end) {
  return Number.isFinite(new Date(start).getTime()) && Number.isFinite(new Date(end).getTime()) && new Date(end).getTime() > new Date(start).getTime()
}
export function needsReturnComment(decision, comment) {
  return decision !== 'RETURNED' || Boolean(String(comment || '').trim())
}

/** Return an error message if a published opportunity lacks a real placement specification. */
export function publishedOpportunityIssue(opportunity, mentor) {
  if (!Number.isInteger(opportunity?.totalHours) || opportunity.totalHours < 1 || opportunity.totalHours > 10000) {
    return 'A published opportunity must define required hours (1–10000)'
  }
  if (!opportunity.startDate || !opportunity.endDate || !validDateOrder(opportunity.startDate, opportunity.endDate)) {
    return 'A published opportunity requires a start date before its end date'
  }
  if (!mentor || mentor.role !== ROLES.MENTOR || !mentor.isActive) {
    return 'A published opportunity requires an active industry mentor'
  }
  if (mentor.organizationId !== opportunity.organizationId) {
    return 'Industry mentor must belong to the opportunity host organization'
  }
  if (opportunity.closingDate && new Date(opportunity.closingDate).getTime() > new Date(opportunity.startDate).getTime()) {
    return 'Application closing date cannot follow the internship start date'
  }
  return null
}

const DAY_MS = 24 * 60 * 60 * 1000
function utcDay(value) {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return NaN
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
}
/**
 * Progress is calculated on inclusive UTC calendar dates, NOT manually selected.
 * Only APPROVED logbook hours should be passed as approvedHours.
 * Internships scheduled for the future are NOT_STARTED. In-progress placement
 * hours are expected linearly across inclusive calendar days.
 */
export function calculatePlacementProgress({ startDate, endDate, requiredHours, approvedHours = 0, asOfDate = new Date() }) {
  const start = utcDay(startDate)
  const end = utcDay(endDate)
  const today = utcDay(asOfDate)
  if (![start, end, today].every(Number.isFinite) || end <= start || !Number.isFinite(requiredHours) || requiredHours <= 0 || !Number.isFinite(approvedHours) || approvedHours < 0) {
    throw new Error('Invalid placement progress input')
  }
  const totalDays = Math.floor((end - start) / DAY_MS) + 1
  const elapsedDays = Math.max(0, Math.min(totalDays, Math.floor((today - start) / DAY_MS) + 1))
  const expectedHours = Math.round((requiredHours * elapsedDays / totalDays) * 100) / 100
  const approved = Math.round(approvedHours * 100) / 100
  let progressStatus
  if (approved >= requiredHours) progressStatus = 'COMPLETED'
  else if (today < start) progressStatus = 'NOT_STARTED'
  else if (today > end) progressStatus = 'OVERDUE'
  else if (approved + 0.001 < expectedHours) progressStatus = 'AT_RISK'
  else progressStatus = 'ON_TRACK'
  return {
    requiredHours,
    approvedHours: approved,
    expectedHours,
    progressStatus,
    asOfDate: new Date(today).toISOString().slice(0, 10),
  }
}
