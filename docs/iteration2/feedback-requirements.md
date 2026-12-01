# Lecturer feedback — implementation requirements

**Owner:** Bishal Khatri | **Status:** Proposed changes agreed for development, pending final team review

## Traceability matrix

| ID | Lecturer concern | Functional requirement | How to demonstrate acceptance | Owner |
|---|---|---|---|---|
| FR-01 | Required hours and dates determined too late | A PUBLISHED opportunity defines `totalHours`, `startDate`, `endDate` | Admin cannot publish with missing or invalid values; student sees the schedule | Safal / Subodh / Nimesh |
| FR-02 | Industry mentor selected twice | Each PUBLISHED opportunity has an eligible active industry mentor belonging to the host organisation | Selecting an opportunity determines its mentor | Safal / Subodh |
| FR-03 | Placement allocation duplicates application approval | Valid application acceptance atomically creates exactly one placement | Admin accepts, student placement appears without another form | Safal / Nimesh |
| FR-04 | Supervisor assignment needs an academic rationale | Student is associated with the relevant cohort; cohort identifies the active academic supervisor | Accepted placement inherits cohort supervisor; missing assignment gives clear validation error | Safal / Nimesh |
| FR-05 | “At risk” lacks a rule | Progress calculated from placement schedule and approved hours | A known 4-week/10-hour-per-week example has an explainable status | Safal / Sunir |
| FR-06 | Extra admin steps reduce usability | Hide routine Allocate Placement nav and provide confirmation within application review | Admin workflow can be completed without navigating to a separate allocation screen | Subodh / Nimesh |
| FR-07 | Prototype should work as a connected system | React actions read/write live APIs for in-scope modules | A change made by admin is visible when student/mentor signs in separately | Nimesh / Sunir |
| FR-08 | Changes must not break permissions | Retain role checks, CSRF, ownership and idempotency | Unauthorized access blocked and integration tests pass | Safal / Sunir |

## Business-rule details

**Opportunity publication:** A draft may be incomplete. A published opportunity must have title, description, organisation, active host-linked mentor, positive required hours, valid start/end dates, and a closing date (if supplied) that does not conflict with the advertised schedule. Rules for publishing after the start date are a product decision to make explicitly; do not silently invent one.

**Cohort assignment:** Model a student membership in a current cohort (with academic supervisor). Determine the appropriate cohort from an explicitly recorded allocation; do not infer based only on student name or email. If multiple memberships are active, use an unambiguous active assignment or block acceptance for administrator resolution.

**Acceptance:** When status changes to ACCEPTED from an allowed preceding state, insert the placement using opportunity mentor, hours, and dates, plus cohort supervisor in the SAME database transaction as status and history updates. If prerequisites fail, nothing is changed. Preserve the one-placement-per-application constraint. Return placement ID to help frontend refresh.

**Progress:** Use only APPROVED logbook hours, not pending/returned entries. Recommended schedule-based expectation: `expectedHours = totalHours * elapsedDays / totalDurationDays`, bounded from 0 to totalHours. Status precedence: NOT_STARTED (before start), COMPLETED (approved hours >= total), OVERDUE (after end with insufficient approved hours), AT_RISK (during placement, below expected), ON_TRACK (during placement, at or above expected). Confirm how date-only values, partial days, public holidays, and approved extensions are treated. The example of 10 hours/week for 4 weeks creates an expectation of around 40 hours, so 25 approved hours is AT_RISK.

**Admin exceptional cases:** Changing an allocated mentor or supervisor should be a controlled, audited reassignment rather than a normal second placement-creation step. Do not delete the existing `POST /api/placements` until API clients and tests have been migrated; restrict or deprecate it in a reviewed change.

## Evidence for lecturer review

- Screenshot: opportunity form with mentor, dates and hours.
- Screenshot: accepted application and resulting student placement without duplicate allocation.
- Screenshot: mentor's pending-hours queue and approval.
- Screenshot: student progress with an explainable expected-versus-approved calculation.
- Screenshot/log: passing integration tests and updated architecture/PR review.
