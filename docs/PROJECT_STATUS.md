# StockFlow Project Status

## Overview

StockFlow is a warehouse and inventory management application with a REST API,
PostgreSQL persistence, authentication and authorization, product and category
master data, orders, stock movements, and a React frontend.

The project has completed the main Phase 7.3 runtime and business improvements
and the three initial Phase 7.4 workstreams: inventory UI workflow testing,
order UI workflow testing, and paginated dropdown options.

Phase 7.4.4 — Full-stack E2E Smoke Workflow has also passed local Windows
validation using a real browser, API, and PostgreSQL test database. The
workflow verifies an ADMIN order lifecycle from draft creation through
confirmation and cancellation, including stock restoration.

HEAD is `17619ce36885b00d895bef27a4e6c9e5fb8865a1` on local `main`, matching
`origin/main`. The current focus is documentation closeout after successful
local Docker validation and GitHub Actions CI run #48.

## Repository and Worktree Notes

- Branch: `main`; HEAD and `origin/main`: `17619ce36885b00d895bef27a4e6c9e5fb8865a1`.
- The five documentation files in this closeout are local uncommitted changes.
- `gemini.md` is an untracked local file outside this documentation scope.
- The current E2E hardening changes cover:
  - `scripts/windows-job-host.ps1`
  - `scripts/run-e2e.mjs`
  - `playwright.config.ts`
- These latest changes remain subject to final review and commit.
- Existing project decisions in `docs/DECISIONS.md` must be preserved.
- Do not reset database volumes or remove historical test fixtures as part
  of this work.

## Completed Work

| Work item                                      | Status    | Full commit SHA                            | Git subject                                                   |
| ---------------------------------------------- | --------- | ------------------------------------------ | ------------------------------------------------------------- |
| SF-01 — Reversible Product Lifecycle           | Committed | `827827bd374bd40f112718007446b8c159c1d9e2` | `feat(products): implement reversible product lifecycle`      |
| SF-02 — Category Detail & Product Filtering    | Committed | `2c6f8f1a0f6c20f5fa1d2d9820dd5b5a56f46368` | `feat(categories): add category detail and product filtering` |
| SF-03 — Database Migration Runner              | Committed | `263cdec87210b2b8f84db77bd26dd5e5e04d6f6e` | `feat(db): add versioned migration runner`                    |
| SF-04 — Authentication Session Recovery        | Committed | `934ac09c9857be11bc21c604f76389b79fdd3527` | `fix(auth): restore sessions after access token expiry`       |
| SF-05 — API Refresh/Retry Error Propagation    | Committed | `fb732544a98adb8bf3f8b1f697e954e5dc63fcf7` | `test(auth): cover refresh and retry error propagation`       |
| SF-06 — OpenAPI Parity                         | Committed | `960372bff0ca76a3cc09df7fd949e045f35e9f11` | `docs(api): align OpenAPI authentication contracts`           |
| SF-07 — Project Progress Ledger                | Committed | `54ca8d041de007f85274ed27c30b5328a17d28ed` | `docs(project): add recovery roadmap and progress ledger`     |
| SF-08 / Phase 7.4.3 — Dropdown Option Fetching | Committed | `297551bbbe33a9a32782c101549f9e2790350d24` | `feat(ui): support paginated dropdown options`                |     |     |
| Phase 7.4.1 — Inventory UI Workflow Testing    | Committed | `7a7b513735dcd3dc0b74b3ff9f4781d0988906db` | `test(inventory): strengthen inventory UI workflow coverage`  |
| Phase 7.4.2 — Orders UI Workflow Testing       | Committed | `93f7566045fb493133031133f26e8e3a2246466e` | `fix(orders): harden order workflow and inventory updates`    |

## Active Phase and Next Action

- **Phase 7.4.4 — Full-stack E2E Smoke Workflow:**
  Locally validated on Windows. The latest run passed one browser-based
  workflow against the real API and PostgreSQL database.
- **Current closeout:** Environment isolation, process cleanup verification,
  trace-on-failure configuration, and documentation synchronization.
- **Remaining Phase 7.5 work:** SF-13 requires a business decision and SF-14
  has remaining documentation/frontend cleanup acceptance criteria. SF-09,
  SF-11, and SF-12 are committed; Phase 7.6 remains the active closeout phase.

See [ROADMAP.md](./ROADMAP.md) for phase dependencies and acceptance
criteria, and [KNOWN_ISSUES.md](./KNOWN_ISSUES.md) for the SF-01–SF-14
issue register.

## Outstanding Risks and Work

- **SF-09 (P2):** Committed in `56ada96e8fb7c76fd04efbbd1ac0fb2305e1ecb4`, with
  lifecycle, inactive-resource, clearance, and restoration tests. Category
  policy remains tracked separately as SF-13.
- **SF-10 (P2):** Inventory and order UI workflow tests are implemented.
  The E2E workflow currently covers one ADMIN order lifecycle, not a complete
  role-based E2E matrix.
- **SF-11 (P2):** Committed in `c55120e3da5a7cb6ca21a0de7d5e264b11536b39`.
- **SF-12 (P2):** Committed in `b048817286c3a4fc8a1618d31b4bc6db413d7504`.
- **SF-13 (P2):** Implementation exists, but the business policy is unresolved
  because no acceptance decision is recorded in `docs/DECISIONS.md`.
- **SF-14 (P3):** HEAD includes frontend/category cleanup and this README
  closeout, but the full original cleanup acceptance criteria remain open.
- **Security follow-up:** Public registration, customer ownership boundaries,
  user administration, and refresh-session hardening require separate
  business and security decisions.
- **Phase 7.6:** CI Run #48 succeeded for HEAD, and local Docker Compose/API
  validation passed. Development dependency findings, limited E2E scope, and
  SF-13/SF-14 follow-up remain visible; this is not a production-readiness
  declaration.

## Phase 7.6 Closeout Evidence

- Backend: CI Run #48 passed ESLint, Prettier, TypeScript checks, build,
  production dependency audit, integration tests, Playwright E2E, Compose
  validation, and Docker image build.
- Frontend: lint, 305/305 tests with coverage, and build passed. Coverage was
  85.45% statements, 85.28% branches, 80.13% functions, and 87.05% lines.
- E2E: the actual runner passed 1/1 ADMIN order lifecycle test with isolated
  schema creation/removal, API/frontend readiness, and Windows process
  containment.
- Compose configuration and `docker compose build api` passed. Existing
  PostgreSQL and API containers were healthy; `/api/v1/health` and
  `/api/v1/ready` returned HTTP 200 with database `ok`.
- Root production audit reported zero vulnerabilities. Full root/frontend
  audits reported 1 critical and 9 moderate development-tree findings in
  ESLint/typescript-eslint/minimatch/cross-spawn tooling. No dependency was
  upgraded or automatically fixed.
- GitHub Actions Run #48 passed both `Quality, Tests and Docker Build` and
  `Frontend Quality, Tests and Build`: https://github.com/zeineddinbachtiar/Stockflow/actions/runs/48112213085.

## Last-Known-Green Validation

Latest recorded E2E validation: CI Run #48 for
`17619ce36885b00d895bef27a4e6c9e5fb8865a1`; the local Docker validation is
also recorded in [VALIDATION_LOG.md](./VALIDATION_LOG.md).

Command:

```bash
npm run test:e2e -- --workers=1
```

Results:

- Windows Job Object containment initialized successfully.
- Frontend environment isolation check passed.
- Database guard confirmed `stockflow_test_db`.
- Per-run E2E schema was created and migrations 001 and 002 applied.
- Demo seed completed.
- API and frontend readiness checks passed.
- Playwright reported **1 test passed**.
- The isolated schema was removed after the test.
- A subsequent PostgreSQL query confirmed the schema no longer existed.
- No listeners remained on ports 3301 and 5181.
- No matching E2E/API/frontend Node.js processes were found.

This is a targeted E2E validation, not a full backend/frontend regression
run. SIGINT/SIGTERM runtime interruption has not been independently tested.

Historical Phase 7.2 test and coverage figures remain a baseline only.
They must not be presented as results of a current full regression run.
