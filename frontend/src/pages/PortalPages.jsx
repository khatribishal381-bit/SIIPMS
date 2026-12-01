import { useState } from 'react'
import { Bell, Check, Download, Search } from 'lucide-react'
import { Button, Card, StatCard, StatusBadge } from '../components/UI'
import RejectHoursDialog from '../components/RejectHoursDialog'
import OpportunityCard from '../components/OpportunityCard'
import ProgressBadge from '../components/ProgressBadge'
import { AdminApplicationsFeedback, AdminOpportunitiesFeedback } from './AdminFeedbackPages'
import AdminSetupPages from './AdminSetupPages'

const statusTone = (status) => ({
  Approved: 'green', Submitted: 'green', Accepted: 'green', 'On track': 'green', Open: 'green',
  Pending: 'orange', 'Due soon': 'orange', Shortlisted: 'orange', Offered: 'orange', 'Overdue log': 'orange',
  'Under review': 'blue', 'Not started': 'blue', 'Ready to submit': 'blue', Draft: 'blue',
  Rejected: 'red', Returned: 'red', 'At risk': 'red', Unsuccessful: 'red',
})[status] || 'blue'
const Pill = ({ children, status = children }) => <StatusBadge tone={statusTone(status)}>{children}</StatusBadge>
const Heading = ({ title, description, action }) => <div className="si-section-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>
const Empty = ({ children }) => <div className="si-empty">{children}</div>
const fmtDate = (s) => { if (!s) return ''; const d = new Date(`${String(s).slice(0,10)}T12:00:00`); return Number.isNaN(d.getTime()) ? s : new Intl.DateTimeFormat('en-AU',{day:'numeric',month:'short',year:'numeric'}).format(d) }
const stat = (label,value,accent) => <StatCard key={label} label={label} value={value} accent={accent} />

function Notifications({ role, notifications }) {
  const relevant = notifications.filter((n) => n.roles.includes(role))
  return <Card><Heading title="Notifications" description="Updates on applications, placement progress and approvals." />
    {relevant.length === 0 && <Empty>No notifications are available from the current backend.</Empty>}
    <div className="si-notification-list">{relevant.map((n) => <article className="si-notification" key={n.id}><div className="si-notification__icon"><Bell size={17}/></div><div><h3>{n.title}</h3><p>{n.message}</p><small>{n.date}</small></div></article>)}</div>
  </Card>
}

function StudentDashboard({ data, actions }) {
  const placement = data.placements[0]
  const approved = data.placements.reduce((sum, item) => sum + item.approvedHours, 0)
  return <>
    <div className="si-stats-grid">{[
      stat('Applications', data.applications.length),
      stat('Placements', data.placements.length),
      stat('Approved hours', String(approved)),
      stat('Progress', placement?.progressLabel || 'Not placed'),
    ]}</div>
    <Card className="si-action-card"><div><h2>My internship progress</h2>
      <p className="si-muted">Only industry mentor-approved logbook hours count towards the required hours.</p></div>
      <Button onClick={() => actions.navigate(placement ? 'logbook' : 'opportunities')}>{placement ? 'Add logbook entry' : 'Find opportunities'}</Button>
    </Card>
    {placement ? <Card className="si-card-spaced">
      <Heading title="My placement" description={`${placement.company} · ${placement.title}`} />
      <div className="si-detail-grid">
        <div><small>Academic supervisor</small><strong>{placement.supervisor?.fullName || 'Unassigned'}</strong></div>
        <div><small>Industry mentor</small><strong>{placement.mentor?.fullName || 'Unassigned'}</strong></div>
        <div><small>Approved hours</small><strong>{placement.approvedHours} / {placement.requiredHours}</strong></div>
      </div><ProgressBadge status={placement.progressStatus}/>
    </Card> : <Card><Empty>No accepted placement has been recorded for your account.</Empty></Card>}
  </>
}

function Opportunities({ data, actions }) {
  const [search, setSearch] = useState('')
  const [discipline, setDiscipline] = useState('All disciplines')
  const [location, setLocation] = useState('All locations')
  const openOpportunities = data.opportunities.filter((o) => o.open !== false)
  const disciplines = [...new Set(openOpportunities.map((o) => o.discipline))].sort()
  const locations = [...new Set(openOpportunities.map((o) => o.location))].sort()
  const filtered = openOpportunities.filter((o) =>
    [o.title, o.company, o.description].join(' ').toLowerCase().includes(search.trim().toLowerCase()) &&
    (discipline === 'All disciplines' || o.discipline === discipline) &&
    (location === 'All locations' || o.location === location)
  )
  return <div className="si-stack">
    <div className="si-search-strip">
      <div className="si-search-box"><Search size={17}/><input aria-label="Search internships or projects" placeholder="Search internships or projects" value={search} onChange={(e) => setSearch(e.target.value)}/></div>
      <select aria-label="Discipline" value={discipline} onChange={(e) => setDiscipline(e.target.value)}><option>All disciplines</option>{disciplines.map((d) => <option key={d}>{d}</option>)}</select>
      <select aria-label="Location" value={location} onChange={(e) => setLocation(e.target.value)}><option>All locations</option>{locations.map((l) => <option key={l}>{l}</option>)}</select>
    </div>
    {filtered.length === 0 && <Card><Empty>No matching opportunities found. Try changing your filters.</Empty></Card>}
    {filtered.map((o) => <OpportunityCard key={o.id} opportunity={o} compact action={
      <Button onClick={() => { actions.setSelectedOpportunity(o.id); actions.navigate('detail') }}>View &amp; apply</Button>
    } />)}
  </div>
}

function OpportunityDetail({ data, actions }) {
  const o = data.opportunities.find((x) => x.id === data.selectedOpportunity)
  if (!o) return <Card><Empty>Opportunity not found.</Empty><Button variant="outline" onClick={() => actions.navigate('opportunities')}>Back to opportunities</Button></Card>
  const submitted = data.applications.find((a) => a.opportunityId === o.id && a.status !== 'Draft')
  return <Card className="si-content-card">
    <Button variant="outline" onClick={() => actions.navigate('opportunities')}>Back to opportunities</Button>
    <div className="si-detail-heading"><Pill status={o.open === false ? 'Not started' : 'Open'}>{o.open === false ? 'Closed' : 'Open'}</Pill><h2>{o.title}</h2><p>{o.company} · {o.location} · {o.type}</p></div>
    <div className="si-detail-grid"><div><small>Duration</small><strong>{o.duration}</strong></div><div><small>Required hours</small><strong>{o.hours}</strong></div><div><small>Closing date</small><strong>{o.closes}</strong></div></div>
    <div className="si-detail-grid"><div><small>Start date</small><strong>{o.startDate || 'Not set'}</strong></div><div><small>End date</small><strong>{o.endDate || 'Not set'}</strong></div><div><small>Industry mentor</small><strong>{o.mentorName || 'Not assigned'}</strong></div></div>
    <h3>About this opportunity</h3><p className="si-body-copy">{o.description}</p>
    {submitted ? <div className="si-row-actions"><Pill>{submitted.status}</Pill><Button variant="outline" onClick={() => actions.navigate('applications')}>View my application</Button></div> :
      <Button disabled={o.open === false} onClick={() => actions.navigate('apply')}>{o.open === false ? 'Applications closed' : 'Apply for this opportunity'}</Button>}
  </Card>
}

function StudentApply({ data, actions }) {
  const opportunity = data.opportunities.find(item => item.id === data.selectedOpportunity)
  const draft = data.applications.find(item => item.opportunityId === opportunity?.id && item.status === 'Draft')
  const submitted = data.applications.find(item => item.opportunityId === opportunity?.id && item.status !== 'Draft')
  const [cover, setCover] = useState(draft?.coverStatement || '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (!opportunity) return <Card><Empty>Opportunity not found.</Empty></Card>
  async function save(submit) {
    if (busy) return
    if (submitted) { setError('You have already submitted an application for this opportunity.'); return }
    if (!opportunity.open) { setError('Applications are closed.'); return }
    if (submit && cover.trim().length < 10) { setError('Enter a cover statement of at least 10 characters.'); return }
    setBusy(true); setError('')
    try {
      await actions.saveApplication({ draftId: draft?.id, opportunityId: opportunity.id, coverStatement: cover.trim(), submit })
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return <Card className="si-form-card">
    <Heading title={`Apply — ${opportunity.company} ${opportunity.type.toLowerCase()}`} description="Complete your application details below."/>
    {submitted ? <div className="si-stack"><p>You already applied for this opportunity.</p><Pill>{submitted.status}</Pill><Button onClick={() => actions.navigate('applications')}>View my applications</Button></div> :
      <form onSubmit={event => { event.preventDefault(); save(true) }}>
        <label className="si-form-label" htmlFor="cover-letter">Cover statement</label>
        <textarea id="cover-letter" className="si-form-control si-cover" value={cover} onChange={event => { setCover(event.target.value); setError('') }} placeholder="Describe your interest and relevant skills."/>
        {error && <p className="si-field-error" role="alert">{error}</p>}
        <div className="si-row-actions"><Button variant="outline" disabled={busy} onClick={() => save(false)}>Save draft</Button><Button type="submit" disabled={busy}>Submit application</Button></div>
      </form>}
  </Card>
}

function Confirmation({ actions }) { return <div className="si-centered"><Card className="si-confirmation"><Pill status="Submitted">Submitted</Pill><h2>Application sent</h2><p>Your application is in the Placement Office queue. You can track its progress under My applications.</p><Button onClick={()=>actions.navigate('applications')}>Track status</Button></Card></div> }
function Applications({ data, actions }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('All statuses')
  const own = data.applications
  const statuses = [...new Set(own.map((a) => a.status))].sort()
  const filtered = own.filter((a) =>
    [a.title, a.status].join(' ').toLowerCase().includes(search.trim().toLowerCase()) &&
    (status === 'All statuses' || a.status === status)
  )
  return <Card className="si-table-card">
    <Heading title="My applications" description="Check your application status or continue a saved draft."/>
    <div className="si-search-strip si-applications-search">
      <div className="si-search-box"><Search size={17}/><input aria-label="Search my applications" placeholder="Search applications" value={search} onChange={(e) => setSearch(e.target.value)}/></div>
      <select aria-label="Application status" value={status} onChange={(e) => setStatus(e.target.value)}><option>All statuses</option>{statuses.map((s) => <option key={s}>{s}</option>)}</select>
    </div>
    {filtered.length === 0 ? <Empty>No applications match your search.</Empty> :
      <div className="si-table-scroll"><table><thead><tr><th>Opportunity</th><th>Submitted</th><th>Status</th><th>Action</th></tr></thead><tbody>{filtered.map((a) => <tr key={a.id}>
        <td>{a.title}</td><td>{a.submitted}</td><td><Pill>{a.status}</Pill></td><td>{a.status === 'Draft' ? <button type="button" className="si-table-action" onClick={() => { actions.setSelectedOpportunity(a.opportunityId); actions.navigate('apply') }}>Continue draft</button> : <span className="si-muted">—</span>}</td>
      </tr>)}</tbody></table></div>}
  </Card>
}

function StudentLogbook({ data, actions }) {
  const [date, setDate] = useState('')
  const [hours, setHours] = useState('8')
  const [activity, setActivity] = useState('')
  const [reflection, setReflection] = useState('')
  const [error, setError] = useState('')
  const [editId, setEditId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [placementId, setPlacementId] = useState(data.placements[0]?.id || '')
  const own = data.logs
  const selectedPlacement = data.placements.find(item => item.id === placementId)
  const approved = selectedPlacement?.approvedHours || 0
  const pending = own.filter(item => item.placementId === placementId && item.status === 'Pending').reduce((sum, item) => sum + item.hours, 0)
  async function submit(event) {
    event.preventDefault()
    if (!placementId) { setError('An accepted placement is required before adding hours.'); return }
    if (!date || !Number.isFinite(Number(hours)) || Number(hours) < 0.5 || Number(hours) > 10 || Number(hours) * 2 % 1 !== 0 || activity.trim().length < 3) {
      setError('Enter a date, between 0.5 and 10 hours in half-hour steps, and an activity of at least 3 characters.'); return
    }
    setBusy(true); setError('')
    try {
      await actions.saveLog({ date, hours, activity: activity.trim(), reflection: reflection.trim() }, placementId, editId)
      setActivity(''); setReflection(''); setEditId(null)
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return <div className="si-stack">
    <Card className="si-form-card"><Heading title={editId ? 'Update returned entry' : 'New logbook entry'} description="Logbook entries are stored in PostgreSQL and reviewed by the assigned mentor."/>
      {data.placements.length === 0 ? <Empty>You need an accepted placement before recording hours.</Empty> :
        <form onSubmit={submit} className="si-stack">
          {data.placements.length > 1 && <label>Placement<select className="si-form-control" value={placementId} onChange={event => setPlacementId(event.target.value)}>{data.placements.map(item => <option key={item.id} value={item.id}>{item.company} — {item.title}</option>)}</select></label>}
          <div className="si-two-fields">
            <label>Date<input className="si-form-control" type="date" value={date} onChange={event => setDate(event.target.value)} required/></label>
            <label>Hours<input className="si-form-control" type="number" min="0.5" max="10" step="0.5" value={hours} onChange={event => setHours(event.target.value)} required/></label>
          </div>
          <label>Activity<textarea className="si-form-control" value={activity} onChange={event => setActivity(event.target.value)} required/></label>
          <label>Reflection<textarea className="si-form-control" value={reflection} onChange={event => setReflection(event.target.value)}/></label>
          {error && <p className="si-field-error" role="alert">{error}</p>}
          <div><Button type="submit" disabled={busy}>{editId ? 'Resubmit for mentor approval' : 'Submit for mentor approval'}</Button></div>
        </form>}
    </Card>
    <Card><div className="si-log-summary"><strong>{approved} / {selectedPlacement?.requiredHours || 0} hours approved</strong><span>Pending {pending} hrs</span>{selectedPlacement && <ProgressBadge status={selectedPlacement.progressStatus}/>}</div>
      <Heading title="Recent entries"/>
      {own.filter(item => item.placementId === placementId).length === 0 && <Empty>No logbook entries yet.</Empty>}
      <div className="si-log-list">{own.filter(item => item.placementId === placementId).map(item =>
        <div className="si-log-entry" key={item.id}><div><strong>{fmtDate(item.date)} · {item.hours} hours</strong><p>{item.activity}</p>{item.comment && <p className="si-rejection-comment">Mentor feedback: {item.comment}</p>}</div>
          <div className="si-entry-end"><Pill>{item.status}</Pill>{item.status === 'Returned' && <Button variant="outline" onClick={() => { setEditId(item.id); setDate(item.date); setHours(String(item.hours)); setActivity(item.activity); setReflection(item.reflection || ''); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Edit &amp; resubmit</Button>}</div>
        </div>)}</div>
    </Card>
  </div>
}

function StudentMilestones() {
  return <Card><Heading title="Milestones"/><Empty>Milestone submission endpoints are not available in the current backend. No documents are being uploaded or saved by this screen.</Empty></Card>
}

export function StudentPortal({ page,data,actions }) {
  if(page==='dashboard') return <StudentDashboard data={data} actions={actions}/>
  if(page==='opportunities') return <Opportunities data={data} actions={actions}/>
  if(page==='detail') return <OpportunityDetail data={data} actions={actions}/>
  if(page==='apply') return <StudentApply key={data.selectedOpportunity} data={data} actions={actions}/>
  if(page==='confirmation') return <Confirmation actions={actions}/>
  if(page==='applications') return <Applications data={data} actions={actions}/>
  if(page==='logbook') return <StudentLogbook data={data} actions={actions}/>
  if(page==='milestones') return <StudentMilestones data={data} actions={actions}/>
  return <Notifications role="student" notifications={data.notifications}/>
}

function MentorDashboard({ data,actions }) {
  const pending = data.logs.filter(item => item.status === 'Pending').length
  const students = new Set(data.placements.map(item => item.application?.studentId)).size
  const reviewed = data.logs.filter(item => item.status !== 'Pending').length
  return <><div className="si-stats-grid">{[
    stat('Assigned students', String(students)), stat('Pending entries', String(pending)),
    stat('Reviewed entries', String(reviewed)), stat('Placements', String(data.placements.length)),
  ]}</div><Card className="si-action-card"><div><h2>{pending ? `${pending} entries need your review` : 'No pending entries'}</h2><p className="si-muted">Review entries for your assigned students and give feedback.</p></div><Button onClick={() => actions.navigate('approvals')}>Open approval queue</Button></Card></>
}

function MentorApprovals({data,actions}) {
  const [rejectId, setRejectId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const pending = data.logs.filter(item => item.status === 'Pending')
  const reviewed = data.logs.filter(item => item.status !== 'Pending')
  async function review(id, decision, comment = '') {
    if (busyId) return
    setBusyId(id); setError('')
    try { await actions.reviewLog(id, decision, comment); setRejectId(null) }
    catch (err) { setError(err.message) }
    finally { setBusyId(null) }
  }
  return <div className="si-stack"><Heading title="Pending hours" description="Review assigned students' submitted logbook entries."/>
    {error && <p className="si-field-error" role="alert">{error}</p>}
    {pending.length === 0 && <Card><Empty>No pending logbook entries.</Empty></Card>}
    {pending.map(item => <Card className="si-approval-card" key={item.id}>
      <Heading title={`${item.student} · ${fmtDate(item.date)}`}/>
      <div className="si-log-detail"><strong>{item.hours} hours</strong><span>{item.activity}</span></div>
      <p className="si-muted">{item.reflection}</p>
      <div className="si-row-actions"><Button disabled={busyId !== null} onClick={() => review(item.id, 'APPROVED')}><Check size={15}/> Approve</Button><Button variant="danger" disabled={busyId !== null} onClick={() => setRejectId(item.id)}>Return hours</Button></div>
    </Card>)}
    {reviewed.length > 0 && <Card><Heading title="Reviewed entries"/><div className="si-log-list">{reviewed.map(item => <div className="si-log-entry" key={item.id}><div><strong>{item.student} · {fmtDate(item.date)} · {item.hours} hrs</strong><p>{item.activity}</p></div><Pill>{item.status}</Pill></div>)}</div></Card>}
    {rejectId && <RejectHoursDialog onClose={() => setRejectId(null)} onReject={comment => review(rejectId, 'RETURNED', comment)}/>}
  </div>
}

function MentorEvaluation() {
  return <Card><Heading title="Final evaluations"/><Empty>The current backend does not provide a final evaluation endpoint. This screen does not submit or store an evaluation.</Empty></Card>
}

export function MentorPortal({page,data,actions}) {
  if(page==='dashboard')return <MentorDashboard data={data} actions={actions}/>
  if(page==='approvals')return <MentorApprovals data={data} actions={actions}/>
  if(page==='evaluation')return <MentorEvaluation data={data} actions={actions}/>
  return <Notifications role="mentor" notifications={data.notifications}/>
}

function SupervisorDashboard({ data, actions }) {
  const atRisk = data.placements.filter(item => ['AT_RISK', 'OVERDUE'].includes(item.progressStatus)).length
  const studentCount = new Set(data.cohorts.flatMap(cohort => cohort.students.map(s => s.studentId))).size
  return <><div className="si-stats-grid">{[
    stat('My students', String(studentCount)), stat('At risk / overdue', String(atRisk), 'red'),
    stat('Placements', String(data.placements.length)), stat('Logbook entries', String(data.logs.length)),
  ]}</div><Card className="si-action-card"><div><h2>Academic cohort progress</h2><p className="si-muted">Flags use calculated progress and approved hours from the backend.</p></div><Button onClick={() => actions.navigate('cohort')}>Open cohort</Button></Card></>
}
function SupervisorCohort({data, actions}) {
  const [query, setQuery] = useState('')
  const rows = data.placements.filter(item => [item.student, item.company, item.progressLabel].join(' ').toLowerCase().includes(query.toLowerCase()))
  return <Card className="si-table-card"><Heading title="Cohort progress" description="Placements assigned to you as academic supervisor." action={<div className="si-search-box si-search-compact"><Search size={16}/><input aria-label="Search cohort" placeholder="Search students" value={query} onChange={event => setQuery(event.target.value)}/></div>}/>
    {rows.length === 0 && <Empty>No placements match your search or are assigned to your account.</Empty>}
    <div className="si-table-scroll"><table><thead><tr><th>Student</th><th>Host placement</th><th>Approved hours</th><th>Expected hours</th><th>Progress</th><th>Action</th></tr></thead>
      <tbody>{rows.map(item => <tr key={item.id}><td><strong>{item.student}</strong></td><td>{item.company}</td><td>{item.approvedHours} / {item.requiredHours}</td><td>{item.expectedHours}</td><td><ProgressBadge status={item.progressStatus}/></td><td><Button variant="outline" onClick={() => { actions.setSelectedStudent(item.student); actions.navigate('review-logs') }}>Review logs</Button></td></tr>)}</tbody>
    </table></div></Card>
}

function SupervisorLogs({data,actions}) {
  const list=data.logs.filter(x=>x.student===data.selectedStudent)
  return <Card><Heading title={`Logbook — ${data.selectedStudent}`} description="Placement activity and mentor approval status." action={<Button variant="outline" onClick={()=>actions.navigate('cohort')}>Back to cohort</Button>}/>{list.length===0?<Empty>No logbook entries recorded for this student.</Empty>:<div className="si-log-list">{list.map(x=><div className="si-log-entry" key={x.id}><div><strong>{fmtDate(x.date)} · {x.hours} hours</strong><p>{x.activity}</p><p>{x.reflection}</p></div><Pill>{x.status}</Pill></div>)}</div>}</Card>
}
function SupervisorMilestones() {
  return <Card><Heading title="Milestone review"/><Empty>The current backend has no milestone review endpoint. No milestone decisions are saved from this page.</Empty></Card>
}

export function SupervisorPortal({page,data,actions}) {
  if(page==='dashboard')return <SupervisorDashboard data={data} actions={actions}/>
  if(page==='cohort')return <SupervisorCohort data={data} actions={actions}/>
  if(page==='review-logs')return <SupervisorLogs data={data} actions={actions}/>
  if(page==='milestone-review')return <SupervisorMilestones data={data} actions={actions}/>
  return <Notifications role="supervisor" notifications={data.notifications}/>
}

function AdminDashboard({data,actions}) {
  const open = data.opportunities.filter(item => item.open).length
  const atRisk = data.placements.filter(item => ['AT_RISK', 'OVERDUE'].includes(item.progressStatus)).length
  const pipeline = data.applications.filter(item => ['Submitted', 'Under review', 'Shortlisted', 'Offered'].includes(item.status)).length
  return <><div className="si-stats-grid">{[
    stat('Open opportunities', open), stat('Applications in progress', pipeline),
    stat('Active placements', data.placements.length), stat('At risk / overdue', atRisk, 'red'),
  ]}</div><Card className="si-card-spaced"><Heading title="Semester snapshot" description="Live application and placement information from PostgreSQL." action={<Button variant="outline" onClick={() => actions.navigate('reports')}>Generate report</Button>}/>
    <div className="si-stats-inline"><div><small>Accepted applications</small><strong>{data.applications.filter(item => item.status === 'Accepted').length}</strong></div>
      <div><small>Pending decisions</small><strong>{pipeline}</strong></div>
      <div><small>At risk / overdue</small><strong className="si-text--red">{atRisk}</strong></div>
      <div><small>Published opportunities</small><strong>{open}</strong></div>
    </div></Card></>
}

function AdminReports({data,actions}) {
  const download=()=>{
    const rows=[['Student','Opportunity','Status','Submitted'],...data.applications.map(x=>[x.student,x.title,x.status,x.submitted])]
    const csv=rows.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}))
    const a=document.createElement('a');a.href=url;a.download='siipms-applications.csv';a.click();URL.revokeObjectURL(url)
    actions.notify('Application report exported.')
  }
  return <Card><Heading title="Placement reports" description="Current semester application and placement overview." action={<Button onClick={download}><Download size={16}/> Export applications CSV</Button>}/><div className="si-stats-grid">{[stat('Applications',data.applications.length),stat('Placements',data.placements.length),stat('Open opportunities',data.opportunities.filter(x=>x.open).length),stat('At risk',data.placements.filter(item => ['AT_RISK', 'OVERDUE'].includes(item.progressStatus)).length,'red')]}</div><div className="si-report-detail"><h3>Application status distribution</h3>{[...new Set(data.applications.map(x=>x.status))].map(s=><div key={s} className="si-report-row"><span>{s}</span><strong>{data.applications.filter(x=>x.status===s).length}</strong></div>)}</div></Card>
}
export function AdminPortal({page,data,actions}) {
  if(page==='dashboard')return <AdminDashboard data={data} actions={actions}/>
  if(page==='applications')return <AdminApplicationsFeedback data={data} actions={actions}/>
  if(page==='opportunities')return <AdminOpportunitiesFeedback data={data} actions={actions}/>
  if(page==='setup')return <AdminSetupPages data={data} actions={actions}/>
  if(page==='reports')return <AdminReports data={data} actions={actions}/>
  return <Notifications role="admin" notifications={data.notifications}/>
}
