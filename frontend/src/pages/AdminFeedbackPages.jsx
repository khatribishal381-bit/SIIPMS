import { useState } from 'react'
import { Search } from 'lucide-react'
import { Button, Card, StatusBadge } from '../components/UI'
import OpportunityForm from '../components/OpportunityForm'
import OpportunityCard from '../components/OpportunityCard'
import '../styles/siipms-feedback.css'

const nextStatus = {
  'Under review': 'Shortlisted',
  Shortlisted: 'Offered',
  Offered: 'Accepted',
}
const displayStatus = (value) => {
  const labels = { UNDER_REVIEW: 'Under review', SHORTLISTED: 'Shortlisted', OFFERED: 'Offered', ACCEPTED: 'Accepted' }
  return labels[value] || value
}
const statusColor = (value) => {
  const status = displayStatus(value)
  if (status === 'Accepted') return 'green'
  if (status === 'Offered' || status === 'Shortlisted') return 'orange'
  return 'blue'
}

export function AdminApplicationsFeedback({ data, actions }) {
  const [query, setQuery] = useState('')
  const filtered = data.applications.filter((a) =>
    [a.student, a.title, a.status].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  )
  const advance = (application) => {
    const from = displayStatus(application.status)
    const next = nextStatus[from]
    if (!next) return
    actions.setApplications((previous) => previous.map((a) => a.id === application.id ? { ...a, status: next } : a))
    actions.notify(`Application moved to ${next}.`)
  }
  return <Card className="si-table-card">
    <div className="si-section-heading">
      <div><h2>Application pipeline</h2><p>Review applications and progress them through the required decision stages.</p></div>
      <div className="si-search-box si-search-compact"><Search size={16}/><input aria-label="Search applications" placeholder="Search applications" value={query} onChange={(event) => setQuery(event.target.value)}/></div>
    </div>
    <div className="si-fb-process"><strong>Application review</strong><span>Under review → Shortlisted → Offered → Accepted</span><small>Placement details are defined by the opportunity and student's cohort; manual allocation is not part of the standard workflow.</small></div>
    <div className="si-table-scroll"><table><thead><tr><th>Student</th><th>Opportunity</th><th>Status</th><th>Next step</th></tr></thead>
      <tbody>{filtered.map((a) => {
        const status = displayStatus(a.status)
        const next = nextStatus[status]
        return <tr key={a.id}>
          <td><strong>{a.student}</strong></td>
          <td>{a.title}</td>
          <td><StatusBadge tone={statusColor(a.status)}>{status}</StatusBadge></td>
          <td>{next
            ? <Button variant="outline" onClick={() => advance(a)}>{next === 'Accepted' ? 'Accept application' : `Move to ${next}`}</Button>
            : <span className="si-muted">{status === 'Accepted' ? 'Decision recorded' : 'No next action'}</span>}</td>
        </tr>
      })}</tbody>
    </table></div>
    {filtered.length === 0 && <p className="si-muted">No applications match your search.</p>}
  </Card>
}

export function AdminOpportunitiesFeedback({ data, actions }) {
  const [adding, setAdding] = useState(false)
  const [filter, setFilter] = useState('All')
  const save = (newOpportunity) => {
    const id = (typeof crypto !== 'undefined' && crypto.randomUUID) ? `opp-${crypto.randomUUID()}` : `opp-${Date.now()}`
    actions.setOpportunities((previous) => [{ ...newOpportunity, id }, ...previous])
    actions.notify(newOpportunity.open ? 'Opportunity published in the portal.' : 'Opportunity draft saved.')
    setAdding(false)
  }
  const items = data.opportunities.filter((o) => {
    if (filter === 'All') return true
    return filter === 'Published' ? o.open !== false : o.open === false
  })
  return <div className="si-stack">
    <Card>
      <div className="si-section-heading">
        <div><h2>Manage opportunities</h2><p>Set the industry mentor, required hours and internship dates when advertising a placement.</p></div>
        <Button onClick={() => setAdding((value) => !value)}>{adding ? 'Close form' : 'Add opportunity'}</Button>
      </div>
      {adding && <OpportunityForm onSave={save} onCancel={() => setAdding(false)} />}
      {!adding && <div className="si-fb-summary">
        <div><span>All opportunities</span><strong>{data.opportunities.length}</strong></div>
        <div><span>Published</span><strong>{data.opportunities.filter((o) => o.open !== false).length}</strong></div>
        <div><span>Draft / closed</span><strong>{data.opportunities.filter((o) => o.open === false).length}</strong></div>
      </div>}
    </Card>
    <div className="si-fb-list-head">
      <h2>Opportunity catalogue</h2>
      <label>Show <select className="si-form-control" value={filter} onChange={(event) => setFilter(event.target.value)}><option>All</option><option>Published</option><option>Draft / closed</option></select></label>
    </div>
    {items.length === 0 && <Card><p className="si-muted">No opportunities to display.</p></Card>}
    {items.map((o) => <OpportunityCard key={o.id} opportunity={o} action={
      <Button variant="outline" onClick={() => {
        if (o.open === false && (!o.mentorId || !o.startDate || !o.endDate)) {
          actions.notify('A mentor and valid dates are required before a draft can be published.')
          return
        }
        actions.setOpportunities((previous) => previous.map((entry) => entry.id === o.id ? { ...entry, open: !entry.open, status: entry.open ? 'DRAFT' : 'PUBLISHED' } : entry))
      }}>{o.open === false ? 'Publish' : 'Close opportunity'}</Button>
    } />)}
  </div>
}
