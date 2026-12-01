import { useState } from 'react'
import { Button, Card } from '../components/UI'
import { BACKEND_ROLES } from '../api/roles'

const field = (title, input) => <label className="si-fb-field"><span>{title}</span>{input}</label>
const control = props => <input className="si-form-control" {...props}/>
const select = (value, update, options, placeholder) => <select className="si-form-control" value={value} onChange={event => update(event.target.value)} required>
  <option value="">{placeholder}</option>{options.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
</select>
const initialUser = { fullName: '', email: '', password: '', role: 'STUDENT', organizationId: '' }

export default function AdminSetupPages({ data, actions }) {
  const [host, setHost] = useState('')
  const [industry, setIndustry] = useState('')
  const [account, setAccount] = useState(initialUser)
  const [cohort, setCohort] = useState({ name: '', semester: '', supervisorId: '' })
  const [assignment, setAssignment] = useState({ cohortId: '', studentId: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const users = data.users || []
  const supervisors = users.filter(user => user.role === BACKEND_ROLES.supervisor).map(user => ({ id: user.id, name: user.fullName }))
  const students = users.filter(user => user.role === BACKEND_ROLES.student).map(user => ({ id: user.id, name: `${user.fullName} (${user.email})` }))
  const organizations = (data.organizations || []).map(org => ({ id: org.id, name: org.name }))
  const cohorts = (data.cohorts || []).map(item => ({ id: item.id, name: `${item.name} (${item.semester})` }))
  async function submit(task, reset) {
    if (busy) return
    setBusy(true); setError('')
    try { await task(); reset() }
    catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return <div className="si-stack">
    <Card><h2>Users and academic cohorts</h2><p className="si-muted">Create host organisations and accounts, then assign each student to a supervised academic cohort before accepting an application. These changes are saved through the backend API.</p>
      {error && <p className="si-field-error" role="alert">{error}</p>}
    </Card>
    <Card><h3>1. Host organisation</h3>
      <form className="si-fb-form" onSubmit={event => { event.preventDefault(); submit(() => actions.createOrganization({ name: host.trim(), industry: industry.trim() }), () => { setHost(''); setIndustry('') }) }}>
        <div className="si-fb-fields">{field('Name', control({ value: host, onChange: event => setHost(event.target.value), minLength: 2, maxLength: 150, required: true }))}
          {field('Industry (optional)', control({ value: industry, onChange: event => setIndustry(event.target.value), maxLength: 100 }))}</div>
        <Button type="submit" disabled={busy}>Create organisation</Button>
      </form>
    </Card>
    <Card><h3>2. Create user account</h3><p className="si-muted">A mentor must belong to a host organisation. Keep the account password private and share it with the intended user through a secure channel.</p>
      <form className="si-fb-form" onSubmit={event => { event.preventDefault(); const body = { ...account }; if (body.role !== BACKEND_ROLES.mentor) delete body.organizationId; submit(() => actions.createUser(body), () => setAccount(initialUser)) }}>
        <div className="si-fb-fields">
          {field('Full name', control({ value: account.fullName, onChange: event => setAccount(p => ({ ...p, fullName: event.target.value })), required: true, minLength: 2, maxLength: 100 }))}
          {field('Email', control({ type: 'email', value: account.email, onChange: event => setAccount(p => ({ ...p, email: event.target.value })), required: true }))}
          {field('Password (minimum 12 characters)', control({ type: 'password', autoComplete: 'new-password', value: account.password, onChange: event => setAccount(p => ({ ...p, password: event.target.value })), minLength: 12, required: true }))}
          {field('Role', <select className="si-form-control" value={account.role} onChange={event => setAccount(p => ({ ...p, role: event.target.value, organizationId: '' }))}><option value={BACKEND_ROLES.student}>Student</option><option value={BACKEND_ROLES.mentor}>Industry mentor</option><option value={BACKEND_ROLES.supervisor}>Academic supervisor</option><option value={BACKEND_ROLES.admin}>Administrator</option></select>)}
          {account.role === BACKEND_ROLES.mentor && field('Mentor host organisation', select(account.organizationId, value => setAccount(p => ({ ...p, organizationId: value })), organizations, 'Choose a registered host'))}
        </div>
        <Button type="submit" disabled={busy}>Create account</Button>
      </form>
    </Card>
    <Card><h3>3. Create academic cohort</h3>
      <form className="si-fb-form" onSubmit={event => { event.preventDefault(); submit(() => actions.createCohort(cohort), () => setCohort({ name: '', semester: '', supervisorId: '' })) }}>
        <div className="si-fb-fields">
          {field('Cohort name', control({ value: cohort.name, onChange: event => setCohort(p => ({ ...p, name: event.target.value })), required: true, minLength: 2 }))}
          {field('Semester', control({ value: cohort.semester, onChange: event => setCohort(p => ({ ...p, semester: event.target.value })), required: true, minLength: 2 }))}
          {field('Academic supervisor', select(cohort.supervisorId, value => setCohort(p => ({ ...p, supervisorId: value })), supervisors, 'Choose supervisor'))}
        </div>
        <Button type="submit" disabled={busy || supervisors.length === 0}>Create cohort</Button>
      </form>
    </Card>
    <Card><h3>4. Assign student to cohort</h3>
      <form className="si-fb-form" onSubmit={event => { event.preventDefault(); submit(() => actions.assignStudent(assignment.cohortId, assignment.studentId), () => setAssignment({ cohortId: '', studentId: '' })) }}>
        <div className="si-fb-fields">
          {field('Cohort', select(assignment.cohortId, value => setAssignment(p => ({ ...p, cohortId: value })), cohorts, 'Choose cohort'))}
          {field('Student', select(assignment.studentId, value => setAssignment(p => ({ ...p, studentId: value })), students, 'Choose student'))}
        </div>
        <Button type="submit" disabled={busy || cohorts.length === 0 || students.length === 0}>Assign student</Button>
      </form>
    </Card>
    {data.cohorts.length > 0 && <Card><h3>Current cohorts</h3><div className="si-log-list">{data.cohorts.map(item => <div key={item.id} className="si-log-entry"><div><strong>{item.name} · {item.semester}</strong><p>Supervisor: {item.supervisor?.fullName || 'Not assigned'}</p><p>{item.students?.length || 0} assigned students</p></div></div>)}</div></Card>}
  </div>
}
