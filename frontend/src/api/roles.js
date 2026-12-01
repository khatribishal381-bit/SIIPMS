// The backend owns these Prisma role values. UI labels are separate.
export const BACKEND_ROLES = Object.freeze({
  student: 'STUDENT',
  mentor: 'INDUSTRY_MENTOR',
  supervisor: 'ACADEMIC_SUPERVISOR',
  admin: 'PLACEMENT_ADMIN',
})

const uiByBackend = Object.freeze(Object.fromEntries(
  Object.entries(BACKEND_ROLES).map(([uiRole, backendRole]) => [backendRole, uiRole]),
))

export function toUiRole(backendRole) {
  return typeof backendRole === 'string' ? uiByBackend[backendRole] ?? null : null
}
