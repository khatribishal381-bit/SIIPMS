# SIIPMS — Iteration 2 lecturer-feedback improvements

**Document owner:** Bishal Khatri (project management, architecture, integration)
**Status:** Implementation specification / planning only — NOT a claim that these features are complete.
**Source:** Lecturer feedback given following the Iteration 1 demonstration.
**Baseline:** `main` after the Iteration 1 merge; create `integration/bishal-khatri-feedback-fixes` from the current `main`.

## Goal

Remove duplicated routine allocation work. The internship opportunity must provide required hours, its placement dates and host mentor before publication. When an administrator accepts an eligible student's application, the system creates an associated placement automatically, using a supervisor from the student's academic cohort. Progress must be calculated from mentor-approved hours and the placement schedule. The React frontend must ultimately use the database-backed API rather than demonstration data for these workflows.

## Scope

1. Opportunity creation and validation: required hours, start/end dates, mentor and host organisation.
2. Cohort-based academic-supervisor assignment.
3. Atomic application acceptance and placement creation.
4. Automatically calculated progress and meaningful statuses.
5. Fewer admin steps and an integrated browser experience.
6. New regression, integration and usability tests.

## Team ownership and merge order

| Owner | Branch | Deliverable | Dependency |
|---|---|---|---|
| Bishal Khatri | `integration/bishal-khatri-feedback-fixes` | Requirements, architecture decisions, integration, PR reviews and final demonstration | Starts first |
| Safal Poudel | `feature/safal-poudel-placement-automation` | Prisma migration, cohort/mentor relationships, acceptance transaction, progress API | Uses this contract; merge first |
| Subodh Dhungel | `feature/subodh-dhungel-workflow-ux` | Admin workflow layout, opportunity form, progress display components | Can begin after design agreement; merge after backend |
| Nimesh Katuwal | `feature/nimesh-katuwal-api-integration` | Authenticated API client; student, mentor and admin page integrations | Pull updated integration branch after backend contract; merge after Subodh |
| Sunir Sunir | `test/sunir-sunir-feedback-regression` | Updated workflow tests, negative cases, browser checks and evidence | Pull combined implementation; merge last |

Do not commit onto another teammate's named branch or alter recorded Iteration 1 QA evidence. Each owner must review and commit their own contribution, then open a pull request targeting the integration branch.

## Required integration gate

- No application is marked ACCEPTED without a corresponding placement being created successfully.
- A second acceptance attempt does not create duplicate placements.
- Opportunities cannot be published without valid hours/dates/host mentor.
- Mentor is attached to the host organisation; student has an active appropriate cohort supervisor.
- Progress uses only APPROVED logbook hours; rejected/returned/pending hours are excluded.
- Admin no longer uses routine manual allocation; exceptional reassignment remains permission-controlled if retained.
- Student, mentor and admin browser paths work against local PostgreSQL through the API.
- Old regression tests are updated where the business rules deliberately changed.
- Automated checks pass; UI walkthrough performed and documented.

## Existing known limitations / secondary issues

Iteration 1's 38-case API suite and 5 backend unit tests passed, but the frontend used demo/browser-stored state. Two React purity lint warnings were observed. Authentication rate-limiting applies broadly to the `/api/auth` router, and clearing an HTTP-only cookie does not revoke a previously copied JWT until expiry. Track these separately; they do not replace the lecturer's core workflow changes.

## Linked documents

- `feedback-requirements.md` — expected behaviour and acceptance criteria.
- `architecture-decisions.md` — business and data decisions, dependencies, non-destructive migration.
- `api-contract.md` — existing and proposed API contracts for all developers.
- `acceptance-and-sprint-plan.md` — handoff and verification gates.

Repository: https://github.com/khatribishal381-bit/SIIPMS
