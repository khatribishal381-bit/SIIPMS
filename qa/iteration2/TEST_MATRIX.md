# SIIPMS Iteration 2 regression test matrix

**Executor:** Sunir Sunir
**Branch:** `qa/sunir-iteration2-regression`
**Status key:** NOT RUN / PASS / FAIL / BLOCKED. Do not mark PASS without executing the test.
**Evidence:** Record browser URL, screenshot ID and error details as appropriate. Do not expose passwords or session cookies.

## Browser and role-based workflow (manual)

| ID | Role | Test action | Expected result | Status | Evidence |
|---|---|---|---|---|---|
| UI-01 | Admin | Log in with real email/password | Admin dashboard opens; no role mismatch | NOT RUN | |
| UI-02 | Admin | Open Users and cohorts | Account and cohort forms open | NOT RUN | |
| UI-03 | Admin | Create host organisation and industry mentor account | Mentor is selectable for the matching host | NOT RUN | |
| UI-04 | Admin | Publish opportunity without mentor | Validation prevents publish; no new published opportunity | NOT RUN | |
| UI-05 | Admin | Publish opportunity with active host mentor, hours and dates | Opportunity visible to students | NOT RUN | |
| UI-06 | Student | Sign up or log in and view opportunities | Only published opportunities shown | NOT RUN | |
| UI-07 | Student | Save and submit application | Application status changes from Draft to Submitted | NOT RUN | |
| UI-08 | Admin | Advance through Under review, Shortlisted, Offered | Each transition works in order; skip not offered | NOT RUN | |
| UI-09 | Admin | Accept offered application before cohort assignment | Clear error; no placement created | NOT RUN | |
| UI-10 | Admin | Create academic cohort, assign student; accept again | One placement is created automatically | NOT RUN | |
| UI-11 | Admin | Check sidebar | No separate Allocate placement workflow | NOT RUN | |
| UI-12 | Student | Open placement dashboard | Dates, required/approved hours and progress from server | NOT RUN | |
| UI-13 | Student | Submit logbook entry | New entry Pending; approved hours unchanged | NOT RUN | |
| UI-14 | Mentor | Sign in and approve assigned pending logbook | Entry Approved; placement approved hours increase | NOT RUN | |
| UI-15 | Mentor | Return a pending entry without reason | Rejected; comment required | NOT RUN | |
| UI-16 | Mentor | Return entry with meaningful reason | Student can see Returned and feedback | NOT RUN | |
| UI-17 | Student | Edit returned entry | Resubmits as Pending | NOT RUN | |
| UI-18 | Supervisor | Sign in and view assigned cohort / placements | Assigned students only; read-only information | NOT RUN | |
| UI-19 | Any role | Log out, then revisit protected route | Login required; personal dashboard not shown | NOT RUN | |
| UI-20 | Any role | Reload after authenticated login | Session restored until cookie expiry | NOT RUN | |
| UI-21 | Admin | Refresh after publishing opportunity | Persisted opportunity remains | NOT RUN | |
| UI-22 | Any role | Disconnect backend then retry data load | Visible error, not misleading sample records | NOT RUN | |
| UI-23 | Admin | Test desktop and narrow viewport | Forms and navigation remain usable | NOT RUN | |
| UI-24 | Any role | Check browser devtools network/console | No unresolved 500s or uncaught errors on tested flows | NOT RUN | |

## Automated suites

| ID | Command | What it verifies | Status | Evidence |
|---|---|---|---|---|
| AUTO-01 | `npm --prefix backend test` | Existing backend tests plus Sunir's 22 boundary tests | PASS | 37/37 backend tests |
| AUTO-02 | `node --test` three frontend test files | Existing API/role tests plus Sunir's 12 tests | PASS | 26/26 frontend tests |
| AUTO-03 | `npm --prefix frontend run build` | Frontend production bundle | PASS | Production build successful |
| AUTO-04 | `npm --prefix frontend run lint` | Oxlint warnings and errors | PASS | Zero errors; one warning |
| AUTO-05 | Local-only API security audit | 35 live HTTP security checks using disposable student | FAIL | 11 passed; QA-LIVE-12 failed |
| AUTO-06 | `node backend/scripts/verify-iteration2-api.mjs` | Existing 25-check positive API workflow (requires QA admin credentials) | NOT RUN | |
| AUTO-07 | `git diff --check` | Whitespace issues before commit | PASS | Whitespace cleanup verified |

Only tests actually run during this QA iteration should be marked PASS. Prior team results are context, not Sunir's execution evidence.
