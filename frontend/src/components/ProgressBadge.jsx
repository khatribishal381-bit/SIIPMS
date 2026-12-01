import { StatusBadge } from './UI'

const display = {
  NOT_STARTED: { label: 'Not started', tone: 'blue' },
  ON_TRACK: { label: 'On track', tone: 'green' },
  AT_RISK: { label: 'At risk', tone: 'red' },
  OVERDUE: { label: 'Overdue', tone: 'red' },
  COMPLETED: { label: 'Completed', tone: 'green' },
}

export default function ProgressBadge({ status }) {
  const normalized = String(status || 'NOT_STARTED').trim().replace(/\s+/g, '_').toUpperCase()
  const info = display[normalized] || { label: String(status || 'Not started'), tone: 'blue' }
  return <StatusBadge tone={info.tone}>{info.label}</StatusBadge>
}
