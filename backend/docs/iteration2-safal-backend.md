# Safal Poudel — Iteration 2 backend: lecturer feedback

> **Status:** Code prepared for review. Not verified against your live PostgreSQL database until migration and integration tests succeed. The existing Iteration 1 evidence does not validate these changes.

## Files changed

- `prisma/schema.prisma`: nullable opportunity start/end dates and mentor link (safe for old rows), new `Cohort` and one current `StudentCohort` record per student.
- `routes/opportunities.js`: published opportunity requires valid `totalHours`, dates, active host-linked mentor; supports draft editing and publishing; rejects edits of placement-defining terms once an application exists.
- `routes/organizations.js`: admin list/create organizations so mentors can be linked to a host organization.
- `routes/cohorts.js`: admin creates cohort with active academic supervisor and assigns one current cohort per student.
- `routes/applications.js`: `OFFERED -> ACCEPTED` creates placement in the same transaction as status and status-history changes. Missing mentor or cohort supervisor blocks acceptance.
- `routes/placements.js`: returns visible placements with `approvedHours`, `expectedHours`, `progressStatus`, `asOfDate`; routine manual `POST /api/placements` responds HTTP 410.
- `lib/rules.js`: published-opportunity validation and calculated progress using approved hours and inclusive UTC calendar days.
- `tests/feedback-rules.test.mjs`: pure business-rule tests. Existing rules tests remain.

## Do not reset your database

The new opportunity fields are **nullable** because existing rows do not contain them. New tables have no preexisting rows. Safal must create and inspect the generated Prisma migration before applying it. Use the pinned **Prisma 6.19.3** executable from `backend/node_modules/.bin`, not unpinned `npx prisma`.

Review new SQL for dropping existing tables/columns before applying. An existing PUBLISHED opportunity without a mentor/dates remains readable, but ACCEPTED status will be blocked until corrected. Existing ACCEPTED applications without placements are **not automatically backfilled**.

## New and changed endpoints

All except health require authenticated session; modifying routes require `X-CSRF-Token`.

| Method | Endpoint | Role | Meaning |
|---|---|---|---|
| GET/POST | `/api/organizations` | admin | List/create host organizations |
| GET/POST | `/api/cohorts` | admin GET/POST; supervisor GET own | List/create academic cohorts |
| POST | `/api/cohorts/:id/students` | admin | Assign or reassign a student to one current cohort |
| GET/POST | `/api/opportunities` | signed-in/admin create | Mentor/date/hour information in results |
| PATCH | `/api/opportunities/:id` | admin | Edit draft and publish valid opportunity |
| PATCH | `/api/applications/:id/status` | admin | ACCEPTED automatically creates placement |
| GET | `/api/placements` | assigned role | Approved and expected hours/status returned |
| POST | `/api/placements` | admin | HTTP 410; manual allocation is retired |

### Suggested local end-to-end setup order

1. Admin creates organization using `POST /api/organizations`.
2. Admin creates industry mentor using existing `POST /api/users`, with `role=INDUSTRY_MENTOR` and the organization's UUID as `organizationId`.
3. Admin creates academic supervisor with `role=ACADEMIC_SUPERVISOR` using existing user endpoint.
4. Admin creates cohort `POST /api/cohorts` with supervisor UUID.
5. Student registers through `/api/auth/register`, admin assigns student to cohort with `/api/cohorts/:id/students`.
6. Admin publishes opportunity with `mentorId`, `totalHours`, `startDate`, `endDate` and host organization name.
7. Student creates and submits an application, admin transitions `UNDER_REVIEW`, `SHORTLISTED`, `OFFERED`, then `ACCEPTED`.
8. Admin confirms status response contains `placement`, and student fetches `/api/placements` (no separate allocation action).
9. Student submits logbook; assigned mentor reviews it. `GET /api/placements` derives the new approved-hours progress.

### Example of opportunity POST request body

```json
{
  "title": "Junior Software Intern",
  "description": "Software development placement with an industry mentor",
  "organizationName": "Nimbus Digital",
  "type": "INTERNSHIP",
  "discipline": "Software",
  "location": "Sydney",
  "totalHours": 120,
  "startDate": "2027-02-01T00:00:00.000Z",
  "endDate": "2027-04-26T00:00:00.000Z",
  "mentorId": "UUID_FROM_YOUR_DATABASE",
  "status": "PUBLISHED"
}
```

`UUID_FROM_YOUR_DATABASE` must be replaced with a real active industry mentor from Nimbus Digital. Do not use a fake UUID in an actual request.

## Progress rule

Use only APPROVED logbook entries. Normalize placement dates and the current date to UTC calendar dates, count start and end as part of the schedule, and linearly allocate required hours across days. `expectedHours = requiredHours * elapsedDays / totalDays`, capped between 0 and requiredHours and rounded to two decimals.

Status order: `COMPLETED` if approved >= required; else `NOT_STARTED` if before start; else `OVERDUE` if after end; else `AT_RISK` if approved below expected; else `ON_TRACK`. A student who meets the target at the due date is ON_TRACK until they reach required hours (then COMPLETED). Calendar days include weekends and holidays; approved extensions and absences are a follow-up decision.

## Known limitations and deliberate compatibility changes

- Existing `POST /api/placements` returns 410. Sunir MUST update the older QA suite that used manual allocation; the old 38-test evidence is historical.
- Cohort membership stores one current assignment per student. Reassignment overwrites the current mapping; persistent reassignment history requires a future audit model.
- Existing opportunities published in Iteration 1 have no new mentor/date data, so cannot create placements on future acceptance until edited (if they already have applications, administrative reconciliation is needed).
- The frontend still needs Nimesh/Subodh integration. This backend package does not change React.
- No live PostgreSQL or end-to-end API test was performed while preparing the package. Safal must verify migrations and connected workflows before committing.

## Review checklist

- [ ] Prisma schema validates and generated migration has no destructive statements.
- [ ] Migration applied to a test copy or backed-up development DB without reset.
- [ ] Prisma Client regenerated; all Node tests pass.
- [ ] Published opportunity requires valid host mentor, dates and hours.
- [ ] Missing cohort/mentor prevents acceptance with no status or history update.
- [ ] Valid acceptance creates exactly one placement in the same transaction.
- [ ] Student and mentor ownership/security still enforced.
- [ ] Only approved logbook hours count towards progress.
- [ ] Sunir updates full API integration tests; Nimesh integrates frontend.
