import { useState } from 'react'
import { Button } from './UI'
import { sameOrganization } from '../data/mentorDirectory'

const initialForm = {
  title: '', organizationName: '', discipline: 'Software', location: 'Sydney',
  type: 'INTERNSHIP', description: '', totalHours: '120', startDate: '', endDate: '',
  closingDate: '', mentorId: '', status: 'PUBLISHED',
}

const formatDate = (date) => date ? new Date(`${date}T12:00:00`).toLocaleDateString('en-AU', {
  day: 'numeric', month: 'short', year: 'numeric',
}) : ''

export default function OpportunityForm({ onSave, onCancel, mentors = [] }) {
  const [form, setForm] = useState(initialForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const matchingMentors = mentors.filter((m) => sameOrganization(m.organizationName, form.organizationName))
  const mentor = matchingMentors.find((m) => m.id === form.mentorId)
  const set = (name, value) => {
    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === 'organizationName' ? { mentorId: '' } : {}),
    }))
    setError('')
  }
  const submit = async (event) => {
    event.preventDefault()
    const title = form.title.trim()
    const organizationName = form.organizationName.trim()
    const description = form.description.trim()
    const totalHours = Number(form.totalHours)
    if (title.length < 4 || organizationName.length < 2 || description.length < 10) {
      setError('Add a title (4+ characters), host organisation and description (10+ characters).')
      return
    }
    if (!Number.isInteger(totalHours) || totalHours <= 0) {
      setError('Required internship hours must be a positive whole number.')
      return
    }
    if (form.status === 'PUBLISHED') {
      if (!mentor) {
        setError('Select a registered industry mentor for this host organisation before publishing.')
        return
      }
      if (!form.startDate || !form.endDate || form.endDate < form.startDate) {
        setError('Set valid internship start and end dates before publishing.')
        return
      }
      if (form.closingDate && form.closingDate > form.startDate) {
        setError('Applications must close on or before the internship start date.')
        return
      }
    } else if (form.startDate && form.endDate && form.endDate < form.startDate) {
      setError('End date cannot be before start date.')
      return
    }
    const datesComplete = Boolean(form.startDate && form.endDate)
    const durationWeeks = datesComplete
      ? Math.max(1, Math.ceil(((new Date(`${form.endDate}T12:00:00`) - new Date(`${form.startDate}T12:00:00`)) / 86400000 + 1) / 7))
      : undefined
    setSaving(true)
    try { await onSave({
      ...form, title, description, organizationName: mentor?.organizationName || organizationName, company: mentor?.organizationName || organizationName,
      totalHours, hours: totalHours, durationWeeks,
      duration: durationWeeks ? `${durationWeeks} weeks` : 'Not set',
      mentorName: mentor?.name || '', mentorId: mentor?.id || null,
      startDate: form.startDate || null, endDate: form.endDate || null,
      closingDate: form.closingDate || null, closes: formatDate(form.closingDate) || 'Not set',
      open: form.status === 'PUBLISHED',
    }) } catch (err) { setError(err.message) } finally { setSaving(false) }
  }
  const labelled = (name, title, control) => <label key={name} className="si-fb-field">
    <span>{title}</span>{control}
  </label>
  return <form onSubmit={submit} className="si-fb-form" noValidate>
    <div className="si-fb-form__intro">Define the placement conditions once, at the time the opportunity is advertised.</div>
    <div className="si-fb-fields">
      {labelled('title', 'Opportunity title', <input className="si-form-control" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Junior Software Intern" required />)}
      {labelled('organizationName', 'Host organisation', <><input list="si-fb-hosts" className="si-form-control" value={form.organizationName} onChange={(e) => set('organizationName', e.target.value)} placeholder="Choose a registered host" required />
        <datalist id="si-fb-hosts">{[...new Set(mentors.map((m) => m.organizationName))].map((host) => <option key={host} value={host} />)}</datalist></>)}
      {labelled('mentorId', 'Industry mentor', <><select className="si-form-control" value={form.mentorId} onChange={(e) => set('mentorId', e.target.value)} disabled={!matchingMentors.length}>
        <option value="">Select registered mentor</option>
        {matchingMentors.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
      </select><small className="si-fb-hint">{matchingMentors.length ? 'Mentors are filtered to the selected host.' : 'Register a mentor for this host before publishing.'}</small></>)}
      {labelled('totalHours', 'Total required hours', <input className="si-form-control" type="number" min="1" step="1" value={form.totalHours} onChange={(e) => set('totalHours', e.target.value)} required />)}
      {labelled('startDate', 'Internship start date', <input className="si-form-control" type="date" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} required={form.status === 'PUBLISHED'} />)}
      {labelled('endDate', 'Internship end date', <input className="si-form-control" type="date" min={form.startDate || undefined} value={form.endDate} onChange={(e) => set('endDate', e.target.value)} required={form.status === 'PUBLISHED'} />)}
      {labelled('closingDate', 'Application closing date', <input className="si-form-control" type="date" max={form.startDate || undefined} value={form.closingDate} onChange={(e) => set('closingDate', e.target.value)} />)}
      {labelled('discipline', 'Discipline', <select className="si-form-control" value={form.discipline} onChange={(e) => set('discipline', e.target.value)}><option>Software</option><option>Data</option><option>Business</option><option>Other</option></select>)}
      {labelled('type', 'Opportunity type', <select className="si-form-control" value={form.type} onChange={(e) => set('type', e.target.value)}><option value="INTERNSHIP">Internship</option><option value="INDUSTRY_PROJECT">Industry project</option></select>)}
      {labelled('location', 'Location', <input className="si-form-control" value={form.location} onChange={(e) => set('location', e.target.value)} />)}
      {labelled('status', 'Publication status', <select className="si-form-control" value={form.status} onChange={(e) => set('status', e.target.value)}><option value="PUBLISHED">Published</option><option value="DRAFT">Save as draft</option></select>)}
    </div>
    {labelled('description', 'Description', <textarea className="si-form-control si-fb-description" value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Describe the work, learning outcomes and responsibilities." required />)}
    {error && <p role="alert" className="si-field-error">{error}</p>}
    <div className="si-fb-form__actions"><Button variant="outline" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={saving}>{form.status === 'PUBLISHED' ? 'Publish opportunity' : 'Save draft'}</Button></div>
  </form>
}
