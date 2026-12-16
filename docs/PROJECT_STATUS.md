# StockFlow Project Status

## Overview

StockFlow is a warehouse and inventory management application with a REST API,
PostgreSQL persistence, authentication and authorization, product and category
management, warehouse management, inventory balances and stock operations,
stock movement history, customer and order workflows, and a React frontend.

The implementation scope includes an Inventory Explorer with warehouse,
category, product, text-search, low-stock, pagination, and warehouse-navigation
filters. It also includes role-based access control, authentication sessions,
refresh-token rotation, Docker Compose deployment, and migration tooling.

The latest verified repository baseline is
`1207ce11bae9f9828fba1339d33312a4d3993f86` (`1207ce1`),
`docs: reconcile project status after closeout`. At closeout start, `main` and
`origin/main` were synchronized and the tracked worktree was clean. GitHub
Actions Run #57 succeeded for this commit on 16 December 2026; both CI jobs
passed:
https://github.com/zeineddinbachtiar/Stockflow/actions/runs/49773245574.
The six files in this final documentation closeout are local changes and are
not represented as committed.

## Repository Baseline Notes

- The commit and CI references in this document describe the latest verified
  committed baseline; they do not imply that a later local worktree is clean.
- The committed E2E workflow implementation and its hardening include:
  - `scripts/windows-job-host.ps1`
  - `scripts/run-e2e.mjs`
  - `playwright.config.ts`
- Existing project decisions in `docs/DECISIONS.md` must be preserved.
- Do not reset database volumes or remove historical test fixtures as part
  of this work.
- Existing untracked files were preserved and excluded from this documentation
  update.

## Phase 7 Closeout Status

| Phase                                                     | Status            | Acceptance evidence / boundary                                                                                                                                                                                                                             |
| --------------------------------------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 7.0 — Repository & Worktree Reconciliation                | Locally Validated | `main`/`origin/main` matched at `1207ce1`; tracked worktree was clean before this documentation update and unrelated untracked files were preserved.                                                                                                       |
| 7.1 — Dependencies & Database Baseline                    | Committed         | Root/frontend `npm ls --depth=0` and full `npm audit` passed with no dependency-tree errors and zero reported vulnerabilities; lock metadata matched; migration acceptance tests and Docker Compose configuration passed. No database or volume was reset. |
| 7.2 — Full Local Quality Gate                             | Locally Validated | Historical full local quality/coverage evidence is retained in [VALIDATION_LOG.md](./VALIDATION_LOG.md); Run #57 also passed the current CI quality gates. No new full local regression was run for this documentation-only closeout.                      |
| 7.3 — P1 Runtime & Business Risks                         | Committed         | SF-01 through SF-06 acceptance criteria are satisfied by committed implementation/tests and the successful Run #57 integration/frontend test jobs. Exact numbered mapping for SF-01, SF-02, and SF-06 is not a phase-closure requirement.                  |
| 7.4 — Integration & Frontend Workflow Coverage            | Committed         | Inventory/order workflows, paginated options and one full-stack ADMIN order-lifecycle smoke workflow are committed and covered by the successful CI workflow. This is not a full role-based browser matrix.                                                |
| 7.5 — Accessibility, Error States & Master Data Lifecycle | Locally Validated | SF-09 through SF-13 are committed and accepted; SF-14 cross-document/frontend cleanup is reconciled in this local documentation closeout. These final documentation changes are not committed.                                                             |
| 7.6 — Final Hardening & CI Closeout                       | Locally Validated | Run #57 and final owner-approved portfolio/demo risk dispositions are recorded. The scope is not production-readiness certification; this final documentation closeout remains uncommitted.                                                                |

## Completed Work

| Work item                                      | Status            | Full commit SHA                            | Git subject                                                                                    |
| ---------------------------------------------- | ----------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| SF-01 — Reversible Product Lifecycle           | Committed         | `827827bd374bd40f112718007446b8c159c1d9e2` | `feat(products): implement reversible product lifecycle`                                       |
| SF-02 — Category Detail & Product Filtering    | Committed         | `2c6f8f1a0f6c20f5fa1d2d9820dd5b5a56f46368` | `feat(categories): add category detail and product filtering`                                  |
| SF-03 — Database Migration Runner              | Committed         | `263cdec87210b2b8f84db77bd26dd5e5e04d6f6e` | `feat(db): add versioned migration runner`                                                     |
| SF-04 — Authentication Session Recovery        | Committed         | `934ac09c9857be11bc21c604f76389b79fdd3527` | `fix(auth): restore sessions after access token expiry`                                        |
| SF-05 — API Refresh/Retry Error Propagation    | Committed         | `fb732544a98adb8bf3f8b1f697e954e5dc63fcf7` | `test(auth): cover refresh and retry error propagation`                                        |
| SF-06 — OpenAPI Parity                         | Committed         | `960372bff0ca76a3cc09df7fd949e045f35e9f11` | `docs(api): align OpenAPI authentication contracts`                                            |
| SF-07 — Project Progress Ledger                | Committed         | `54ca8d041de007f85274ed27c30b5328a17d28ed` | `docs(project): add recovery roadmap and progress ledger`                                      |
| SF-08 / Phase 7.4.3 — Dropdown Option Fetching | Committed         | `297551bbbe33a9a32782c101549f9e2790350d24` | `feat(ui): support paginated dropdown options`                                                 |
| Phase 7.4.1 — Inventory UI Workflow Testing    | Committed         | `7a7b513735dcd3dc0b74b3ff9f4781d0988906db` | `test(inventory): strengthen inventory UI workflow coverage`                                   |
| Phase 7.4.2 — Orders UI Workflow Testing       | Committed         | `93f7566045fb493133031133f26e8e3a2246466e` | `fix(orders): harden order workflow and inventory updates`                                     |
| Inventory Explorer                             | Committed         | `22d5213ae0c5ef5f8f4b2d296ffc5a80afb46345` | `feat(inventory): add inventory explorer and warehouse navigation`                             |
| SF-09 — Master-Data Lifecycle                  | Committed         | `56ada96e8fb7c76fd04efbbd1ac0fb2305e1ecb4` | `feat: enforce master-data lifecycle and stock clearance rules`                                |
| SF-10 — Operational Workflow Tests             | Committed         | `aa2cdd6dfee295ad25abaa1e1391d9d97643c8e2` | `test(e2e): add isolated order lifecycle smoke test`                                           |
| SF-11 — Modal Lifecycle and Accessibility      | Committed         | `c55120e3da5a7cb6ca21a0de7d5e264b11536b39` | `fix(ui): complete modal accessibility lifecycle`                                              |
| SF-12 — Stale-Data Error Visibility            | Committed         | `b048817286c3a4fc8a1618d31b4bc6db413d7504` | `fix(ui): preserve cached data on refetch errors`                                              |
| SF-13 — Category Deactivation Policy           | Committed         | `146092f11541430ac896db0ebc87a9fd10b6ff2b` | `docs: update project status and documentation`                                                |
| SF-14 — Documentation & Frontend Cleanup       | Locally Validated | —                                          | Final six-file documentation consistency closeout; uncommitted under the no-commit instruction |
| Authentication session hardening               | Committed         | `bc7fe48aa186988e946fc1620e671e42ec75c612` | Auth session lifecycle, cleanup, and hardening                                                 |
| Dependency and formatting maintenance          | Committed         | `2394f6c5b71397000b4f6be11260e610cb697242` | Dependency audit and formatting maintenance                                                    |

## Active Phase and Next Action

- **Phase 7.3:** committed. SF-01 through SF-06 meet their documented
  acceptance criteria; unknown exact numbering for SF-01, SF-02, and SF-06
  does not prevent phase closure.
- **Phase 7.4:** committed. CI Run #57 passed the focused ADMIN browser
  workflow; broader Sales/Warehouse browser coverage remains outside the
  accepted smoke scope.
- **Phase 7.5:** locally validated. SF-14's final cross-document/frontend
  cleanup is complete in this closeout worktree; it remains uncommitted under
  the no-commit instruction.
- **Phase 7.6:** locally validated. CI and approved portfolio/demo risk
  dispositions are recorded; no production-readiness certification is made.
- No application-code blocker remains in the accepted Phase 7 scope. The
  documentation changes in this closeout have not been staged or committed.

See [ROADMAP.md](./ROADMAP.md) for phase dependencies and acceptance
criteria, and [KNOWN_ISSUES.md](./KNOWN_ISSUES.md) for the SF-01–SF-14
issue register.

## Accepted Risks and Deferred Work

The project owner approved the portfolio/demo scope and the following
dispositions on 16 December 2026; details are recorded in
[DECISIONS.md](./DECISIONS.md):

- Customer records remain shared master data; per-sales-user ownership is not
  part of the current scope.
- Public registration continues to create `SALES_STAFF`; invitation-only
  onboarding and administrator-facing user management are outside the
  portfolio scope.
- JavaScript-readable `sessionStorage` and distinct duplicate-email responses
  remain accepted demo-scope security limitations. Refresh-session controls
  themselves are implemented.
- In-memory rate limiting is accepted only for one application instance.
- Bounded authentication-session cleanup remains manual at current scale.
- Draft prices remain snapshots from the latest create/item update; order
  confirmation uses the saved snapshot.
- One ADMIN order-lifecycle browser E2E is the accepted full-stack smoke scope.

Deferred until workload/deployment requirements justify them: PostgreSQL
`statement_timeout` and `lock_timeout`, automated session-cleanup scheduling,
SIGINT/SIGTERM interruption tests, and E2E runner simplification. The
transaction error-preservation and warehouse-lock-helper observations are
resolved.

StockFlow is **not certified as production-ready for multi-user organizational
deployment**. A broader deployment requires a new product, security, and
operational acceptance review.

## Latest Validation Evidence

### Current CI evidence — Run #57

- CI URL:
  https://github.com/zeineddinbachtiar/Stockflow/actions/runs/49773245574
- Commit: `1207ce11bae9f9828fba1339d33312a4d3993f86`
  (`docs: reconcile project status after closeout`).
- Both CI jobs and all reported steps succeeded on 16 December 2026.
- The backend/Docker job passed integration tests, the ADMIN E2E smoke,
  production dependency audit, Compose validation, and Docker image build.
- The frontend job passed installation, ESLint, tests with coverage, and build.
- CI audits production dependencies only. The Phase 7.1 local root and
  frontend full audits are recorded separately in [VALIDATION_LOG.md](./VALIDATION_LOG.md).

### Historical CI evidence — Run #55 (14 December 2026)

- CI URL:
  https://github.com/zeineddinbachtiar/Stockflow/actions/runs/49320929491
- Commit: `87536f094c1596bbf108c26119a115393447041c` (`87536f0`).
- Backend: 181 integration tests passed, 0 failed.
- Frontend: 35 test files and 317 tests passed, 0 failed.
- CI coverage: statements 86.68%, branches 85.09%, functions 81.89%, lines
  88.23%.
- Both CI quality jobs and the Docker/API build passed.
- The CI production audit reported zero vulnerabilities.
- The focused ADMIN E2E workflow passed.

### Local evidence

- Previously supplied local logs reported full root/frontend lint,
  typecheck/test-typecheck/build, and frontend 317-test coverage passes.
- Local frontend coverage: statements 86.68%, branches 84.88%, functions
  81.89%, lines 88.23%.
- Later full root/frontend audits reported zero vulnerabilities after dependency
  updates.
- Tracked-file Prettier checks passed across 237 tracked files.

Successful CI and targeted tests do not amount to a general production-
readiness certification.

## Last-Known-Green Validation

The latest verified CI result is Run #57 for commit
`1207ce11bae9f9828fba1339d33312a4d3993f86`
(https://github.com/zeineddinbachtiar/Stockflow/actions/runs/49773245574).
It passed both CI jobs. Historical local Docker validation and Runs #48 and
#55 remain recorded in [VALIDATION_LOG.md](./VALIDATION_LOG.md). Historical
Phase 7.2 test and coverage figures remain baselines, not results of a new full
local regression in this documentation closeout.
