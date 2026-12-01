# SIIPMS Iteration 2 - QA and Regression Testing

QA contributor: Sunir Sunir

## Contribution

- 22 additional backend regression tests.
- 12 additional frontend regression tests.
- Regression test matrix.
- Defect and observation register.
- QA execution report.

No installer files, PowerShell scripts, ZIP archives or standalone testing utilities are included in this contribution.

## Verified automated results - 1 December 2026

| Check | Result |
|---|---|
| Backend tests | 37 passed, 0 failed |
| Frontend tests | 26 passed, 0 failed |
| Production build | Passed |
| Frontend lint | 0 errors, 1 warning |
| Live API security | 11 passed before registration request failed |
| Manual browser matrix | Pending |

## Outstanding findings

QA-LIVE-12 stopped at student registration with "fetch failed". The root cause is not confirmed. The remaining 23 live checks were not executed.

The React set-state-in-effect warning remains nonblocking.

Manual browser tests UI-01 to UI-24 require recorded execution evidence.

## Release status

Automated regression tests passed. Full QA sign-off remains pending successful live security and manual browser verification.