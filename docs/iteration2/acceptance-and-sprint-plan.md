# Sprint plan and definition of done

**Owner:** Bishal Khatri | **Purpose:** Guide task creation and PR review. This document is NOT proof of Jira tasks already created.

## Proposed issue titles

| Work item | Owner | Dependencies | Acceptance summary |
|---|---|---|---|
| F01 Opportunity mentor, dates and hours | Safal | None | Publish requires valid terms and host mentor |
| F02 Cohort-supervisor assignment | Safal | F01 contract agreement | Deterministic supervisor resolution |
| F03 Atomic auto-placement on acceptance | Safal | F01, F02 | Exactly one placement; rollback on failure |
| F04 Approved-hours progress calculation | Safal | F03 | Reproducible status and calculation inputs |
| F05 Admin opportunity UI and reduced duplication | Subodh | F01 field design | New fields and no routine allocation nav |
| F06 React API/session integration | Nimesh | Safal API baseline | Real login, opportunities, applications, placements, logs |
| F07 Mentor/student/supervisor live views | Nimesh | F04, F05, F06 | Correct data for each role |
| F08 Regression + negative + UI tests | Sunir | Integrated F03/F07 | New automated and browser evidence |
| F09 Architecture/PR reviews, release and demo | Bishal | All | Changes reviewed and main integrated |

## Suggested sprint stages

**Prepare:** Bishal writes the requirements and freezes contract proposals. Safal and Subodh agree on field names and the opportunity form.

**Implement:** Safal develops schema/API and supplies migration; Subodh implements reusable visual pieces. Once Safal's contract is merged, Nimesh connects frontend flows.

**Verify:** Sunir extends tests, checks full workflow with a real database and records defects. All developers fix issues in their own feature areas.

**Review/release:** Bishal reviews PRs, builds frontend, tests backend, verifies migrations and demonstrates the workflow. Merge integration to main only after review.

## Pull request checklist

- [ ] PR describes the linked feedback requirement IDs (FR-01 etc.).
- [ ] Owner of the branch and reviewer are identifiable.
- [ ] Data changes include migration SQL and backwards compatibility discussion.
- [ ] No secrets, `.env`, test passwords or `node_modules` committed.
- [ ] Frontend build/lint results documented; new errors fixed.
- [ ] Backend tests pass; new regression tests cover changed business rules.
- [ ] Role and ownership restrictions retained; failing prerequisites cannot partially update state.
- [ ] UI screenshots and test outputs are actual evidence, not sample/expected output.

## Final demonstration scenario

1. Administrator registers a host mentor and prepares an opportunity with 120 hours and fixed start/end dates.
2. Student sees and applies for that exact opportunity.
3. Administrator follows review statuses and accepts. Student's academic cohort provides the supervisor.
4. Placement is automatically created and appears in the student and mentor portals.
5. Student submits a logbook entry. Assigned mentor returns with comment, student revises, mentor approves.
6. Progress updates from APPROVED hours and an explainable expected-hours rule.

## Evidence preservation

Keep Iteration 1 branches, report screenshots and the 38-case results as historical baseline. Re-run updated cases for new code. Log new QA results in a new file/path so nobody mistakes old tests as validation of redesigned workflow.
