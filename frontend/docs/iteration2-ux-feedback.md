# Iteration 2 — Subodh Dhungel: lecturer-feedback UX changes

## Scope
- Replace routine manual allocation with a coherent opportunity → application pipeline UI.
- Require a host-linked mentor, dates and required hours before publishing a new opportunity.
- Surface advertised placement conditions on student opportunity cards and details.
- Add a reusable progress badge for statuses supplied by the backend.
- Follow a consistent flow: UNDER_REVIEW → SHORTLISTED → OFFERED → ACCEPTED.

## Technical handoff to Nimesh
- `OpportunityForm` accepts a `mentors` prop, currently populated from **example interface data**, not live records. Load real `/api/organizations` and mentor records from the authenticated API; replace sample IDs with actual UUIDs.
- `AdminOpportunitiesFeedback` currently stores form submissions via `actions.setOpportunities`, which writes to browser state/local storage. Replace this handler with POST `/api/opportunities` and fetch refreshed server state. Do not submit sample mentor IDs to Prisma.
- `AdminApplicationsFeedback` currently updates local status only. Replace this handler with the authenticated application-status API including CSRF. Only the backend must create placements on acceptance. Do not create placements in the browser.
- The old `allocation` route redirects to the application pipeline as a defensive fallback. It is removed from the sidebar.
- `OpportunityCard` accepts legacy seeded data and the new property names (`totalHours`, `startDate`, `endDate`, `mentorName`). Expand it using backend fields in Nimesh's task.
- `ProgressBadge` displays statuses, but does not calculate them. The backend remains responsible for expected and approved hours and status.
- Existing hardcoded dashboard counts, login role selection and demo logbook storage belong to Nimesh's API integration task.

## Checks
- `npm --prefix frontend run build`
- `npm --prefix frontend run lint` (existing React purity warnings are separately recorded)
- In the browser: admin → Manage opportunities; try incomplete publish; select Nimbus Digital and Priya Sharma; fill dates/hours; publish; verify student can view dates and mentor; use application pipeline; confirm Allocate placement is absent from navigation.

No backend, Prisma schema, authentication, or database file is modified in this contribution.
