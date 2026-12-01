# SIIPMS Iteration 2 - QA defect and observation register

No defects are marked fixed or closed without verification. Insert screenshots, dates, severity, reproduction steps and commit references when defects are confirmed.

| Ref | Finding | Classification | Current evidence | Status / action |
|---|---|---|---|---|
| OBS-01 | React `set-state-in-effect` lint warning in `frontend/src/App.jsx` | Nonblocking quality warning | Earlier Nimesh lint output: one warning, zero errors | Re-run and log; fix separately if required |
| OBS-02 | Browser-based acceptance, role isolation and mentor actions have not yet been fully recorded for Sunir's QA | Evidence gap | Automated tests alone do not verify complete browser workflow | Execute manual matrix UI-01 to UI-24 |
| OBS-03 | The final evaluation screen has no persistence endpoint | Known scope limitation | Existing MentorEvaluation page displays an unsupported-feature notice | Do not report final evaluations as implemented |
| OBS-04 | Logout clears the browser cookie but does not revoke a copied JWT until expiration | Security design limitation | Backend uses short-lived stateless JWT, no revocation store | Document residual risk; consider server-side sessions in future iteration |

## New issue template

**ID:** DEF-XX
**Title:**
**Severity:** High / Medium / Low
**Test case:**
**Environment / commit:**
**Steps to reproduce:**
**Expected:**
**Actual:**
**Screenshot or log:**
**Owner:**
**Fix commit / retest status:**

## DEF-01 - Live registration request failed
- Date: 2026-12-01
- Test: QA-LIVE-12
- Expected: Student registration returns HTTP 201.
- Actual: fetch failed after 11 security checks passed.
- Root cause: Not yet confirmed.
- Status: OPEN - requires backend log inspection and retesting.
- Remaining live security checks: Not executed.

## QA-LIVE-12 - Registration request failure

- Status: OPEN
- Date: 1 December 2026
- Expected: Student registration returns HTTP 201.
- Actual: The client reported "fetch failed".
- Evidence: 11 preceding security checks passed.
- Remaining checks: QA-LIVE-13 to QA-LIVE-35 were not executed.
- Root cause: Not confirmed.
- Required action: Inspect backend logs and repeat the live test after diagnosis.
