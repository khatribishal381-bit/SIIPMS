import { useState } from 'react'
import { Search } from 'lucide-react'
import { Button, Card, StatusBadge } from '../components/UI'
import OpportunityForm from '../components/OpportunityForm'
import OpportunityCard from '../components/OpportunityCard'
import '../styles/siipms-feedback.css'

const nextStatus = {
  Submitted: 'Under review',
  'Under review': 'Shortlisted',
  Shortlisted: 'Offered',
  Offered: 'Accepted',
}
const displayStatus = (value) => {
  const labels = { SUBMITTED: 'Submitted', UNDER_REVIEW: 'Under review', SHORTLISTED: 'Shortlisted', OFFERED: 'Offered', ACCEPTED: 'Accepted', REJECTED: 'Rejected' }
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
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const advance = async (application) => {
    const next = nextStatus[displayStatus(application.status)]
    if (!next || busyId) return
    setBusyId(application.id); setError('')
    const status = next.toUpperCase().replaceAll(' ', '_')
    try { await actions.advanceApplication(application, status) }
    catch (err) { setError(err.message) }
    finally { setBusyId(null) }
  }
  return <Card className="si-table-card">
    <div className="si-section-heading">
      <div><h2>Application pipeline</h2><p>Review applications and progress them through the required decision stages.</p></div>
      <div className="si-search-box si-search-compact"><Search size={16}/><input aria-label="Search applications" placeholder="Search applications" value={query} onChange={(event) => setQuery(event.target.value)}/></div>
    </div>
    {error && <p className="si-field-error" role="alert">{error}</p>}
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
            ? <Button variant="outline" disabled={busyId !== null} onClick={() => advance(a)}>{next === 'Accepted' ? 'Accept application' : `Move to ${next}`}</Button>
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
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const save = async newOpportunity => {
    await actions.saveOpportunity(newOpportunity)
    setAdding(false)
  }
  const toggle = async opportunity => {
    if (busyId) return
    setBusyId(opportunity.id); setError('')
    try { await actions.toggleOpportunity(opportunity) }
    catch (err) { setError(err.message) }
    finally { setBusyId(null) }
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
      {adding && <OpportunityForm onSave={save} onCancel={() => setAdding(false)} mentors={data.mentors} />}
      {error && <p className="si-field-error" role="alert">{error}</p>}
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
      <Button variant="outline" disabled={busyId !== null} onClick={() => toggle(o)}>{o.open === false ? 'Publish' : 'Move to draft'}</Button>
    } />)}
  </div>
}
