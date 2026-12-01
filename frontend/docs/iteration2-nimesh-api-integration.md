# Iteration 2 — Nimesh Katuwal: Frontend to Backend API Integration

## Scope

The frontend now reads and changes real SIIPMS data through the Express/Prisma/PostgreSQL API. It does not silently substitute localStorage or fake records if the backend is unavailable. Logged-in roles come from the authenticated `GET /api/auth/me` or `POST /api/auth/login` response, rather than the previous role-selection shortcuts. Session JWTs stay in secure-by-configuration HttpOnly cookies and the CSRF token stays in JavaScript memory. This integration uses the existing Vite proxy of `/api` to `http://localhost:5000`.

### Connected workflows

- Login, current-user restore and sign-out (`/api/auth`).
- Admin user creation, host organisations, cohort creation and assigning students to cohorts (`/api/users`, `/api/organizations`, `/api/cohorts`).
- Admin opportunity creation, draft/published status, and host-linked mentor options using real user UUIDs (`/api/opportunities`).
- Student opportunity listings, application drafts, edits and submission (`/api/applications`).
- Admin application decision status changes. **Accepting an offered application generates a placement on the backend**, including the opportunity's mentor and the student's cohort supervisor.
- Student, mentor, supervisor and admin placements (`/api/placements`) with **server-calculated** required/approved/expected hours and progress status.
- Student logbook create/update and assigned mentor approve/return (`/api/logbooks`).
- Admin reports based on records returned by the API, not seeded dashboard counts.

### Small backend read-contract adjustment

An admin-only `GET /api/users` response now exposes `organizationId` together with the existing public user fields. This is necessary to filter real industry mentors to the correct host organisation during opportunity publication. It does **not** expose password hashes or personal session details. All role restrictions remain in backend middleware.

### Demo / manual integration walkthrough

1. Start PostgreSQL 16, backend (`npm --prefix backend run dev`) and frontend (`npm --prefix frontend run dev`) in separate PowerShell terminals. The frontend is available at `http://localhost:5173`.
2. Sign in with a **real backend-created administrator account**. Do not use the old role-selection buttons; they have been removed.
3. Under **Users and cohorts**, create a host organisation, an industry mentor linked to that host, an academic supervisor, a student account and a cohort. Assign the student to the cohort.
4. Under **Manage opportunities**, create a published internship with registered host and mentor, start/end dates, application closing date, hours and description.
5. Sign out; sign in as the student; find the opportunity, save a draft, edit it or submit it. The visible application status should be `Submitted`.
6. As administrator, open Applications and transition that application through `Under review` → `Shortlisted` → `Offered` → `Accepted`. The resulting placement appears in the actual `/api/placements` endpoint.
7. As the student, open Logbook and submit 0.5–10 hours. The entry is `Pending` and does not yet count towards approved progress.
8. As the assigned industry mentor, approve the entry. As the student, sign in again and confirm that approved hours and calculated progress reflect the approved entry.
9. As the academic supervisor, open Cohort and check the corresponding student's server-calculated status and logs.
10. Verify that no administrator navigation links to manual Allocate Placement. If the backend is unavailable, the page should display an API error rather than sample records.

### Development checks

```powershell
Set-Location E:\SIIPMS
node --test .\frontend\tests\iteration2-api-integration.test.mjs
npm --prefix frontend run build
npm --prefix frontend run lint
npm --prefix backend test
```

### API rules / limitations

- Backend authorization decides which records each role can access. The React client is not an authorization boundary.
- When an administrator accepts an application without a student cohort, the backend returns a validation error and no placement is generated.
- The backend contract currently exposes no milestone submission, notification feed or final evaluation endpoints. These screens explicitly say the relevant service is unavailable; they do not falsely imply data is saved.
- The session cookie has a 15-minute expiry. On expiry, signing in again may be required.
- CORS and the Vite proxy assume the UI is opened at `http://localhost:5173`; avoid mixing localhost with 127.0.0.1 when testing cookies and origins.
- The backend existing login rate limit is 20 requests per IP per 15 minutes. Avoid automated rapid login loops.
- Browser-level end-to-end verification is still required in the Windows environment before the Git branch is committed. Eight isolated API client/adapter tests passed when the package was built, but those tests do not replace live UI testing.

## Team handoff

This contribution is for **Nimesh Katuwal**, branch `feature/nimesh-katuwal-api-integration`. After browser and build tests, Nimesh opens a pull request into `integration/bishal-khatri-feedback-fixes`. **Sunir Sunir** then owns browser regression tests, documented evidence and edge-case checks.
