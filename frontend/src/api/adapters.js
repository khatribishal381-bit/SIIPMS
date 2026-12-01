const LABELS = {
  DRAFT: 'Draft', SUBMITTED: 'Submitted', UNDER_REVIEW: 'Under review',
  SHORTLISTED: 'Shortlisted', OFFERED: 'Offered', ACCEPTED: 'Accepted', REJECTED: 'Rejected',
  PENDING: 'Pending', APPROVED: 'Approved', RETURNED: 'Returned',
}
export const statusLabel = value => LABELS[value] || value || 'Unknown'
const dateOnly = iso => iso ? String(iso).slice(0, 10) : ''
const dateText = iso => iso ? new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso)) : '—'
export const mapOpportunity = item => ({
  ...item, company: item.organization?.name || '', organizationName: item.organization?.name || '',
  mentorName: item.mentor?.fullName || '', open: item.status === 'PUBLISHED',
  hours: item.totalHours, duration: item.durationWeeks ? `${item.durationWeeks} weeks` : 'Not set',
  closes: dateText(item.closingDate),
})
export const mapApplication = (item, usersById = {}) => ({
  ...item, student: usersById[item.studentId]?.fullName || 'My application',
  title: `${item.opportunity?.organization?.name || 'Host'} — ${item.opportunity?.title || 'Opportunity'}`,
  status: statusLabel(item.status), submitted: dateText(item.submittedAt),
})
export const mapPlacement = item => ({ ...item,
  student: item.application?.student?.fullName || 'Student',
  company: item.application?.opportunity?.organization?.name || 'Host',
  title: item.application?.opportunity?.title || 'Placement',
  progressLabel: ({ NOT_STARTED: 'Not started', ON_TRACK: 'On track', AT_RISK: 'At risk', OVERDUE: 'Overdue', COMPLETED: 'Completed' })[item.progressStatus] || statusLabel(item.progressStatus),
})
export const mapLogbook = (item, placementsById = {}) => ({
  ...item, date: dateOnly(item.entryDate), status: statusLabel(item.status),
  comment: item.reviewComment || '', student: placementsById[item.placementId]?.student || 'Student',
})
export const toIso = value => value ? new Date(`${value}T12:00:00`).toISOString() : null
export function opportunityBody(form) {
  return {
    title: form.title, description: form.description, organizationName: form.organizationName,
    type: form.type, discipline: form.discipline, location: form.location,
    durationWeeks: form.durationWeeks || undefined, totalHours: Number(form.totalHours),
    mentorId: form.mentorId || null, status: form.status,
    startDate: toIso(form.startDate), endDate: toIso(form.endDate), closingDate: toIso(form.closingDate),
  }
}
export function logbookBody(form) {
  return {
    entryDate: toIso(form.date), hours: Number(form.hours),
    activity: form.activity, reflection: form.reflection,
  }
}
