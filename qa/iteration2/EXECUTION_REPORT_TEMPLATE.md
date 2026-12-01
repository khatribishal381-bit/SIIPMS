# Iteration 2 - QA test execution report

**QA developer:** Sunir Sunir  
**Date/time:** [Fill after execution]  
**Git branch and commit:** [Paste `git rev-parse --short HEAD`]  
**Operating system / browser:** Windows 11 / [browser version]  
**Backend/database:** Node Express / PostgreSQL `siipms_dev` (development only)  
**Evidence directory:** [Path printed by the PowerShell runner]  

## 1. Automated results (fill from logs)

| Suite | Number executed | Passed | Failed | Notes / evidence |
|---|---:|---:|---:|---|
| Backend tests | — | — | — | `backend-unit-tests.log` |
| Frontend tests | — | — | — | `frontend-unit-tests.log` |
| Frontend production build | — | — | — | `frontend-build.log` |
| Frontend lint | — | — | — | `frontend-lint.log` |
| Live API security (local only) | — | — | — | `live-security.log` |
| Existing full API workflow | — | — | — | Additional output / screenshot |

Do **not** convert warnings into failures unless the command exits unsuccessfully. State lint warning counts accurately.

## 2. Manual browser regression results

Number of UI tests executed: [ ]  
PASS: [ ]  
FAIL: [ ]  
BLOCKED: [ ]  
Not run: [ ]  
Screenshots: [ ]

Record each completed result in `TEST_MATRIX.md`; cite its test ID in the screenshots or appendix.

## 3. Defects and risk

Confirmed defects: [IDs and evidence, or none observed]  
Known limitations: [Refer to DEFECT_LOG.md]  
Outstanding work: [If any]

## 4. Release decision

**Decision:** Ready for Bishal integration review / Blocked pending fix  
**Justification:** [Ground in actual test output, not assumptions]

## 5. GitHub evidence

**QA branch:** `qa/sunir-iteration2-regression`  
**QA commit:** [ ]  
**Pull request URL:** [ ]  
**Reviewed by:** [ ]  
**Merged into:** `integration/bishal-khatri-feedback-fixes` [only mark if verified]
