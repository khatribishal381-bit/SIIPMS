// Interface-only directory for previewing mentor selection.
// Nimesh will replace these examples with organization/mentor API responses.
// Never send these example IDs to the backend as real user IDs.
export const mentorDirectory = [
  { id: 'sample-nimbus-mentor', name: 'Priya Sharma', organizationName: 'Nimbus Digital' },
  { id: 'sample-citytech-mentor', name: 'Alex Morgan', organizationName: 'CityTech Labs' },
]

export const sameOrganization = (a, b) =>
  String(a || '').trim().toLocaleLowerCase() === String(b || '').trim().toLocaleLowerCase()
