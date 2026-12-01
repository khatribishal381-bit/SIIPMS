# Iteration 2 - Sunir Sunir - QA and regression evidence

This is Sunir's **new, separate QA contribution**, based on the integrated branch after Nimesh's PR #4. The package only adds tests, a live security-check utility, and documentation. It does not replace existing React screens, modify production routes, or change the Prisma schema.

## What is included

- `backend/tests/iteration2-qa-regression.test.mjs`: 22 automated backend business-rule tests.
- `frontend/tests/iteration2-qa-client.test.mjs`: 12 automated frontend API, authentication, adapter, and CSRF tests.
- `backend/scripts/qa-iteration2-security.mjs`: 35 independent HTTP security checks of the running local backend, including a freshly registered disposable student. **It writes ONE local test student to PostgreSQL, and does not remove the student.** No administrator password is required. Do not run against any production instance.
- `scripts/run-iteration2-qa.ps1`: Windows PowerShell evidence runner. Stores command output outside Git at `E:\SIIPMS-Backups\Sunir-Iteration2-QA-<timestamp>`.
- `qa/iteration2/TEST_MATRIX.md`: browser and API regression checklist; not marked as passed until verified.
- `qa/iteration2/EXECUTION_REPORT_TEMPLATE.md`: factual test evidence log for submission.
- `qa/iteration2/DEFECT_LOG.md`: defect register, including known nonblocking lint warning.

## Minimum reproducible commands (PowerShell)

From `E:\SIIPMS`:

```powershell
npm --prefix backend test
node --test .\frontend\tests\iteration2-api-integration.test.mjs .\frontend\tests\iteration2-role-mapping.test.mjs .\frontend\tests\iteration2-qa-client.test.mjs
npm --prefix frontend run build
npm --prefix frontend run lint
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-iteration2-qa.ps1
```

For the live security test, start `npm run dev` in `E:\SIIPMS\backend` in another terminal, then run:

```powershell
Invoke-RestMethod http://localhost:5000/api/health
node .\backend\scripts\qa-iteration2-security.mjs
```

The live script is restricted to `http://localhost` or equivalent loopback hosts. It creates a new student using a random email and password, tests HTTP 401/403/400 boundaries, checks cookie flags and logout behaviour, and displays the exact result of each check. It is not a replacement for the existing 25-check happy-path workflow verification (`backend/scripts/verify-iteration2-api.mjs`) or a browser demonstration.

To record all available CLI evidence in one location after the local backend is running:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-iteration2-qa.ps1 -IncludeLiveSecurity
```

**Important:** The development database contains test accounts and records made by earlier verification. Do not run the live script repeatedly after a failure until you identify the issue. Keep credentials out of screenshots and Git. The PowerShell evidence runner does not create commits.

## Known limits

1. Unit tests validate business-rule and client-adapter behaviour, but do not prove browser interactions.
2. The live negative-permission tests use one STUDENT account and therefore do not exercise every possible mentor/supervisor conflict. Full role workflow evidence remains part of the manual test matrix.
3. JWT logout clears the browser cookie; the server does not maintain a session revocation table, so an already-copied token would remain usable until expiry. This is a design limitation worth documenting, not a failed test claim.
4. The frontend was previously observed to have one React `set-state-in-effect` lint warning. It compiles; whether it remains must be determined by a fresh lint run.
5. The final evaluations screen had no corresponding backend endpoint in the integrated code; do not claim persistence of evaluations.

## Git handoff

After tests and browser checks, stage only Sunir's new test and QA files, review with `git diff --cached --check`, commit as Sunir, then push `qa/sunir-iteration2-regression`. Open a pull request with **base** `integration/bishal-khatri-feedback-fixes`, **compare** `qa/sunir-iteration2-regression`. Bishal reviews and merges after the evidence is verified.
