# Architecture decisions — feedback iteration

**Owner:** Bishal Khatri. The items below describe the TARGET design, not the current implementation.

## What exists in Iteration 1

- React/Vite prototype with role-based screens, some local/browser-stored data.
- Express routes for users, opportunities, applications, placements and logbooks.
- Prisma/PostgreSQL relationships including unique `Application(studentId, opportunityId)` and unique `Placement(applicationId)`.
- `Opportunity` has `totalHours` and `durationWeeks` but not placement start/end dates or industry mentor.
- `PATCH /api/applications/:id/status` changes status and history. `POST /api/placements` separately allocates a placement.

## ADR-01 — Opportunity is the placement specification

**Decision:** Keep `Opportunity.totalHours` and add `startDate`, `endDate`, and a host-linked industry-mentor reference; avoid a second, conflicting set of fields on the admin placement form. Validate presence before PUBLISHED status. Existing drafts remain readable.

**Reason:** The advertised placement terms must be known before a student applies. A placement will snapshot those terms on acceptance, preserving historical truth if an opportunity is edited later.

## ADR-02 — Cohorts own academic-supervisor assignments

**Decision:** Add a `Cohort` concept with an academic supervisor and student membership; use the student's applicable cohort to resolve supervisor on acceptance.

**Reason:** The supervisor is assigned academically rather than by industry host. Never guess a supervisor when mapping is absent or ambiguous.

## ADR-03 — Acceptance and placement creation are one transaction

**Decision:** Extend `PATCH /api/applications/:id/status` for ACCEPTED to validate opportunity/mentor/cohort details and commit application transition, audit history and one placement atomically.

**Reason:** Prevents ACCEPTED applications with missing placements and duplicate manual work. Concurrent requests must be handled safely; unique database constraints remain authoritative.

## ADR-04 — Derived, not manually set, progress labels

**Decision:** Derive status from placement dates, total required hours and sum of APPROVED entries. Return the inputs (`requiredHours`, `approvedHours`, `expectedHours`, `asOfDate`) alongside `progressStatus` for transparency. Persisting a redundant manual progress label is not required.

**Reason:** Lecturer requested a defensible determination, rather than three manually chosen labels. Record treatment of part-days and calendar vs working days in implementation docs.

## ADR-05 — Cohesive frontend, permission checks on server

**Decision:** Admin reviews applications and sees placement creation outcome on the same journey. Frontend uses authenticated API calls with cookies, Origin checks and CSRF token requirements; backend alone enforces roles and ownership. Do not expose demo role switcher as production authentication.

## Target relationships (conceptual; not yet implemented)

```mermaid
erDiagram
    ORGANIZATION ||--o{ OPPORTUNITY : publishes
    ORGANIZATION ||--o{ USER : employs_mentor
    USER ||--o{ OPPORTUNITY : mentors
    COHORT ||--o{ STUDENT_COHORT : has
    USER ||--o{ STUDENT_COHORT : member
    USER ||--o{ COHORT : supervises
    USER ||--o{ APPLICATION : submits
    OPPORTUNITY ||--o{ APPLICATION : receives
    APPLICATION ||--o| PLACEMENT : becomes
    PLACEMENT ||--o{ LOGBOOK_ENTRY : tracks
```

## Non-destructive migration requirements

1. Add nullable columns or new tables first; do not assume old opportunities already have mentor/dates.
2. Keep old drafts and applications accessible. Block publishing of incomplete opportunities until corrected.
3. For previously ACCEPTED applications without placements, define a reviewed reconciliation approach rather than creating inaccurate automatic data.
4. Do not use `prisma migrate reset` against existing data. Safal generates and reviews a migration SQL script.
5. Confirm Prisma models and indexes, test on a copy of the development DB, then migrate the shared development DB.
6. Update contracts, QA scripts and browser flow together. Maintain an identifiable Iteration 1 commit/branch.

## Open decisions for the team

- How the team defines 'active' cohort membership and handles a student switching cohorts.
- Whether dates are inclusive calendar days or institutional working days.
- How extensions, leave and mentor replacements change expected progress.
- Whether automatic creation happens immediately upon ACCEPTED or whether the system uses an intermediate acceptance-pending-prerequisites status. Current recommendation: fail acceptance if prerequisites are missing.
