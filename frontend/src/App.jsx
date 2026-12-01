import { useCallback, useEffect, useState } from 'react'
import PortalLayout from './layouts/PortalLayout'
import LoginPage from './pages/LoginPage'
import { StudentPortal, MentorPortal, SupervisorPortal, AdminPortal } from './pages/PortalPages'
import { login, logout, request, restoreSession } from './api/client'
import { BACKEND_ROLES, toUiRole } from './api/roles'
import { mapApplication, mapLogbook, mapOpportunity, mapPlacement, logbookBody, opportunityBody } from './api/adapters'
import './styles/siipms.css'

const views = { student: StudentPortal, mentor: MentorPortal, supervisor: SupervisorPortal, admin: AdminPortal }
const emptyData = { applications: [], opportunities: [], logs: [], placements: [], cohorts: [], mentors: [],
  milestones: [], notifications: [], users: [], organizations: [], selectedOpportunity: null, selectedStudent: null, evaluation: null }

export default function App() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [page, setPage] = useState('dashboard')
  const [selectedOpportunity, setSelectedOpportunity] = useState(null)
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [data, setData] = useState(emptyData)
  const [toast, setToast] = useState('')
  const role = toUiRole(user?.role)

  const refresh = useCallback(async (currentUser) => {
    if (!currentUser) return
    const currentRole = toUiRole(currentUser.role)
    const requests = [request('/opportunities'), request('/placements'), request('/logbooks')]
    if (currentRole === 'student' || currentRole === 'admin') requests.push(request('/applications'))
    if (currentRole === 'admin') requests.push(request('/users'), request('/organizations'), request('/cohorts'))
    if (currentRole === 'supervisor') requests.push(request('/cohorts'))
    const results = await Promise.all(requests)
    const [rawOpportunities, rawPlacements, rawLogs] = results
    const rawApplications = ['student', 'admin'].includes(currentRole) ? results[3] : []
    const users = currentRole === 'admin' ? results[4] : []
    const organizations = currentRole === 'admin' ? results[5] : []
    const cohorts = currentRole === 'admin' ? results[6] : currentRole === 'supervisor' ? results[3] : []
    const usersById = Object.fromEntries(users.map(u => [u.id, u]))
    const placements = rawPlacements.map(mapPlacement)
    const placementsById = Object.fromEntries(placements.map(p => [p.id, p]))
    const orgById = Object.fromEntries(organizations.map(org => [org.id, org.name]))
    const mentors = users.filter(u => u.role === BACKEND_ROLES.mentor && u.organizationId).map(u => ({
      id: u.id, name: u.fullName, organizationName: orgById[u.organizationId] || '',
    }))
    setData({
      opportunities: rawOpportunities.map(mapOpportunity), placements,
      applications: rawApplications.map(app => mapApplication(app, { ...usersById, [currentUser.id]: currentUser })),
      logs: rawLogs.map(log => mapLogbook(log, placementsById)), mentors, cohorts, users, organizations,
      milestones: [], notifications: [], evaluation: null,
    })
  }, [])

  useEffect(() => {
    let active = true
    restoreSession().then(currentUser => { if (active) setUser(currentUser) })
      .catch(error => { if (active && error.status !== 401) setLoadError(error.message) })
      .finally(() => { if (active) setChecking(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!user) return
    let active = true
    // Loading state applies to first sign-in and explicit refreshes.
    Promise.resolve().then(() => { if (active) setLoading(true) })
    refresh(user).then(() => { if (active) setLoadError('') })
      .catch(error => { if (active) setLoadError(error.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [user, refresh])

  const navigate = target => { setPage(target); setToast(''); window.scrollTo({ top: 0 }) }
  const notify = message => setToast(message)
  const signIn = async (email, password) => { const account = await login(email, password); setLoadError(''); setUser(account); setPage('dashboard') }
  const signOut = async () => {
    try { await logout() } catch { /* Clear the local view even if the server rejects logout. */ }
    setUser(null); setData(emptyData); setLoadError(''); setToast(''); setPage('dashboard')
  }
  const run = async (task, success) => {
    try { await task(); await refresh(user); setLoadError(''); notify(success) }
    catch (error) { notify(error.message); throw error }
  }
  const createOrganization = form => run(
    () => request('/organizations', { method: 'POST', body: form }), 'Host organisation created.',
  )
  const createUser = form => run(
    () => request('/users', { method: 'POST', body: form }), 'Account created.',
  )
  const createCohort = form => run(
    () => request('/cohorts', { method: 'POST', body: form }), 'Academic cohort created.',
  )
  const assignStudent = (cohortId, studentId) => run(
    () => request(`/cohorts/${encodeURIComponent(cohortId)}/students`, { method: 'POST', body: { studentId } }),
    'Student assigned to academic cohort.',
  )
  const saveOpportunity = form => run(
    () => request('/opportunities', { method: 'POST', body: opportunityBody(form) }),
    form.status === 'PUBLISHED' ? 'Opportunity published.' : 'Opportunity draft saved.',
  )
  const toggleOpportunity = opportunity => run(
    () => request(`/opportunities/${encodeURIComponent(opportunity.id)}`, {
      method: 'PATCH', body: { status: opportunity.open ? 'DRAFT' : 'PUBLISHED' },
    }), opportunity.open ? 'Opportunity moved to draft.' : 'Opportunity published.',
  )
  const advanceApplication = (item, status) => run(
    () => request(`/applications/${encodeURIComponent(item.id)}/status`, { method: 'PATCH', body: { status } }),
    status === 'ACCEPTED' ? 'Accepted; placement created automatically.' : `Application moved to ${status.replaceAll('_', ' ').toLowerCase()}.`,
  )
  const saveApplication = async ({ draftId, opportunityId, coverStatement, submit }) => {
    try {
      let draft
      if (draftId) draft = await request(`/applications/${encodeURIComponent(draftId)}`, { method: 'PATCH', body: { coverStatement } })
      else draft = await request('/applications', { method: 'POST', body: { opportunityId, coverStatement } })
      if (submit) await request(`/applications/${encodeURIComponent(draft.id)}/submit`, { method: 'POST' })
      await refresh(user)
      navigate(submit ? 'confirmation' : 'applications')
      if (!submit) notify('Application draft saved.')
    } catch (error) { notify(error.message); throw error }
  }
  const saveLog = (form, placementId, editId) => run(
    () => request(editId ? `/logbooks/${encodeURIComponent(editId)}` : '/logbooks', {
      method: editId ? 'PATCH' : 'POST',
      body: { ...logbookBody(form), ...(!editId ? { placementId } : {}) },
    }), 'Logbook entry submitted for mentor review.',
  )
  const reviewLog = (id, decision, comment = '') => run(
    () => request(`/logbooks/${encodeURIComponent(id)}/review`, { method: 'POST', body: { decision, comment } }),
    decision === 'APPROVED' ? 'Hours approved.' : 'Hours returned with mentor feedback.',
  )

  if (checking) return <main className="si-api-state">Checking SIIPMS session…</main>
  if (!user) return <><LoginPage onEnter={signIn}/>{loadError && <p className="si-api-alert" role="alert">{loadError}</p>}</>
  if (!views[role]) return <main className="si-api-state">This account role is not supported.</main>
  const Portal = views[role]
  const context = { ...data, currentUser: user, selectedOpportunity, selectedStudent }
  const actions = { navigate, notify, saveOpportunity, toggleOpportunity, advanceApplication, saveApplication,
    saveLog, reviewLog, createOrganization, createUser, createCohort, assignStudent, setSelectedOpportunity, setSelectedStudent }
  return <PortalLayout role={role} activePage={page} onNavigate={navigate} onSignOut={signOut} userName={user.fullName}
    titleOverride={{ apply: 'Apply for internship', detail: 'Opportunity details', confirmation: 'Application sent', 'review-logs': 'Review logbook' }[page]}>
    {loadError ? <div className="si-api-alert" role="alert">{loadError} <button type="button" onClick={() => { setLoadError(''); setLoading(true); refresh(user).catch(e => setLoadError(e.message)).finally(() => setLoading(false)) }}>Retry</button></div> :
      loading ? <div className="si-api-state">Loading data from SIIPMS…</div> : <Portal page={page} data={context} actions={actions}/>}
    {toast && <div className="si-toast" role="status">{toast}<button type="button" aria-label="Dismiss" onClick={() => setToast('')}>×</button></div>}
  </PortalLayout>
}
