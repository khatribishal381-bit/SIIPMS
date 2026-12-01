import { Card, StatusBadge } from './UI'

function dateLabel(value) {
  if (!value) return 'Not set'
  const date = new Date(/^\d{4}-\d\d-\d\d$/.test(value) ? `${value}T12:00:00` : value)
  return Number.isNaN(date.getTime())
    ? String(value)
    : new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

export default function OpportunityCard({ opportunity: o, action, compact = false }) {
  const published = o.status === 'PUBLISHED' || (o.status !== 'DRAFT' && o.open !== false)
  const mentor = o.mentorName || o.mentor?.fullName || 'Not assigned'
  const totalHours = o.totalHours ?? o.hours ?? 'Not set'
  const organization = o.organizationName || o.company || o.organization?.name || 'Unknown host'
  return (
    <Card className={`si-fb-opportunity ${compact ? 'si-fb-opportunity--compact' : ''}`}>
      <div className="si-fb-opportunity__content">
        <div className="si-fb-opportunity__top">
          <StatusBadge tone={published ? 'green' : 'orange'}>{published ? 'Published' : 'Draft / closed'}</StatusBadge>
          <span className="si-fb-opportunity__type">{o.type || 'Internship'}</span>
        </div>
        <h3 className="si-fb-opportunity__title">{o.title}</h3>
        <p className="si-fb-opportunity__host">{organization}{o.location ? ` · ${o.location}` : ''}</p>
        <dl className="si-fb-opportunity__details">
          <div><dt>Required hours</dt><dd>{totalHours}</dd></div>
          <div><dt>Start</dt><dd>{dateLabel(o.startDate)}</dd></div>
          <div><dt>End</dt><dd>{dateLabel(o.endDate)}</dd></div>
          <div><dt>Industry mentor</dt><dd>{mentor}</dd></div>
        </dl>
        {!compact && o.description && <p className="si-fb-opportunity__desc">{o.description}</p>}
      </div>
      {action && <div className="si-fb-opportunity__actions">{action}</div>}
    </Card>
  )
}
