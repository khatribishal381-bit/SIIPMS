# API contract for frontend/backend integration

**Document owner:** Bishal Khatri. Safal and Nimesh must agree before implementation. These are TARGET contracts unless explicitly noted as existing.

## Existing endpoints in current backend

| Method | Endpoint | Existing behaviour |
|---|---|---|
| GET | `/api/health` | Health JSON |
| GET / POST | `/api/opportunities` | List; admin creates (currently hours optional, no mentor/dates) |
| GET / POST | `/api/applications` | List and create student draft |
| PATCH | `/api/applications/:id` | Edit draft cover statement |
| POST | `/api/applications/:id/submit` | Submit student draft |
| PATCH | `/api/applications/:id/status` | Admin changes application status/history (currently no auto-placement) |
| GET / POST | `/api/placements` | List visible placements; admin manually creates |
| GET / POST | `/api/users` | Admin lists/creates users |

## Proposed revised opportunity request

`POST /api/opportunities` (admin, authenticated session and CSRF token)

```json
{
  "title": "Junior Software Intern",
  "description": "Software development internship with mentor supervision",
  "organizationName": "Nimbus Digital",
  "type": "INTERNSHIP",
  "discipline": "Software",
  "location": "Sydney",
  "totalHours": 120,
  "startDate": "2027-02-01T00:00:00.000Z",
  "endDate": "2027-04-26T00:00:00.000Z",
  "mentorId": "<uuid-of-existing-host-industry-mentor>",
  "status": "PUBLISHED"
}
```

The example UUID is intentionally a placeholder. Safal should return a normal response containing opportunity ID, full display details and mentor summary. Publishing must fail with useful validation errors if mentor is inactive/wrong host or dates/hours invalid. A DRAFT may allow incomplete fields.

## Cohort endpoints (proposed, not present yet)

- `GET /api/cohorts` — admin/supervisor filtered cohort visibility.
- `POST /api/cohorts` — admin creates cohort with name, semester, supervisorId.
- `POST /api/cohorts/:id/students` — admin assigns student membership; reject duplicate active membership if it would make supervisor ambiguous.
- A separate membership update endpoint may be added if required; audit reassignments.

The precise URLs and shapes must be finalised by Safal before Nimesh codes their consumers.

## Application acceptance (existing endpoint, changed behaviour)

`PATCH /api/applications/:id/status` with `{ "status": "ACCEPTED" }`.

**Required backend sequence (one transaction):** verify allowed status transition; find opportunity data and active host mentor; find student's unambiguous cohort supervisor; update application; append history; create one placement using opportunity's terms. If any prerequisite is missing, return validation error and do not change application status. For duplicate/replay, avoid producing multiple placements; existing unique constraint on applicationId must remain.

**Proposed success response:**

```json
{
  "id": "<application-uuid>",
  "status": "ACCEPTED",
  "placement": {
    "id": "<placement-uuid>",
    "mentorId": "<mentor-uuid>",
    "supervisorId": "<supervisor-uuid>",
    "startDate": "2027-02-01T00:00:00.000Z",
    "endDate": "2027-04-26T00:00:00.000Z",
    "requiredHours": 120
  }
}
```

Contract is illustrative and not yet implemented. Align actual types, error responses and HTTP statuses in the Safal/Nimesh PR review.

## Placement and progress reads (proposed additions)

`GET /api/placements` currently exists. Enrich returned placements with `approvedHours`, `expectedHours`, `progressStatus` and `asOfDate`, optionally through a dedicated `GET /api/placements/:id/progress` endpoint if required. These fields must be computed by the server from database records. Visibility: student only their placements, mentor only assigned ones, supervisor only assigned/cohort ones, administrator across authorised scope.

## Authentication integration notes

Use `credentials: 'include'` in browser `fetch` requests. Browser must receive and send the session cookie; state-changing endpoints must send the CSRF token from the authenticated session. The existing backend restricts Origin and checks roles server-side. Do not store raw JWTs in localStorage or fake a logged-in role from static UI data.

## Compatibility rule

Safal merges backend schema/routes first. Nimesh then rebases or merges the integration branch and implements exact confirmed API responses. Sunir updates tests for auto-placement rather than expecting the old manual `POST /api/placements` in the normal workflow.
