# StockFlow Validation Log

This is an evidence-based historical and current validation ledger.

Each entry distinguishes historical validation from recent execution. A passing
targeted test does not imply that the full backend/frontend suite or CI is
currently green.

Commands and environments are included where the available execution records
establish them. Missing evidence is explicitly identified rather than inferred.

---

## Phase 7.2 — Full Local Quality Gate Baseline

- **Status:** Historical baseline.
- Backend tests: **118 passed**.
- Frontend tests: **187 passed**.
- Coverage: statements **78.22%**, branches **78.73%**, functions
  **74.49%**, lines **80.51%**.
- **Evidence limitation:** These figures were supplied as the baseline
  cross-reference. Detailed command output and execution environment are not
  present in the audit record. They were not rerun during subsequent phase work.

## SF-01 — Reversible Product Lifecycle

- **Commit:** `827827bd374bd40f112718007446b8c159c1d9e2`.
- Lifecycle integration tests: **5/5 passed**.
- Master-data, inventory, and order integration tests: **70 tests passed**.
- Targeted frontend tests: **34/34 passed**.
- Backend and frontend type checks: **passed**.
- **Evidence classification:** Historical validation result from the prior
  task record; not rerun for SF-07.

## SF-02 — Category Detail & Product Filtering

- **Commit:** `2c6f8f1a0f6c20f5fa1d2d9820dd5b5a56f46368`.
- Backend integration tests: **25 passed**.
- Targeted frontend tests: **24 passed**.
- Backend and frontend type checks: **passed**.
- Invalid `categoryId` inputs, including non-positive, non-integer, and
  out-of-range values, were rejected in the recorded validation.
- A valid positive but non-existing category ID returned an empty result.
- **Evidence classification:** Historical validation result from the prior
  task record; not rerun for SF-07.

## SF-03 — Database Migration Runner

- **Commit:** `263cdec87210b2b8f84db77bd26dd5e5e04d6f6e`.
- Migration-runner integration tests: **6/6 passed**.
- Test database setup: **passed**.
- Isolated fresh Docker-volume check applied migrations `001` and `002`.
- `schema_migrations` contained both versions and `auth_sessions` existed.
- Development database schema/data fingerprint was reported unchanged.
- Docker test container and temporary volume were cleaned up.
- No development volume reset was performed.
- **Evidence classification:** Historical validation result from the prior
  task record; not rerun for SF-07.

## SF-04 — Authentication Session Recovery

- **Commit:** `934ac09c9857be11bc21c604f76389b79fdd3527`.
- Targeted authentication tests: **35 tests across 4 files**.
- Frontend TypeScript check: **passed**.
- **Evidence classification:** Historical validation result from the prior
  task record; not rerun for SF-07.

## SF-05 — API Refresh/Retry Error Propagation

- **Commit:** `fb732544a98adb8bf3f8b1f697e954e5dc63fcf7`.
- Targeted authentication/API tests: **36 tests across 3 files**.
- Frontend TypeScript check: **passed**.
- **Evidence classification:** Historical validation result from the prior
  task record; not rerun for SF-07.

## SF-06 — OpenAPI Parity

- **Commit:** `960372bff0ca76a3cc09df7fd949e045f35e9f11`.
- OpenAPI documentation tests: **3/3 passed**.
- `npm run test:typecheck`: **passed**.
- **Evidence classification:** Historical validation result from the prior
  task record; not rerun for SF-07.

## SF-07 — Project Progress Ledger

- **Commit:** `54ca8d041de007f85274ed27c30b5328a17d28ed`.
- The ledger task did not run source tests, typecheck, lint, or build.
- The project status, roadmap, known-issue, validation, and existing decision
  documents were reviewed for consistency and historical traceability.
- Commit references and phase mappings were reconciled against the available
  Git history and recovery audit.
- `git diff --check` completed without reported whitespace errors.
- **Evidence limitation:** Documentation review is not a runtime validation
  of application behavior.
- **Evidence classification:** Historical documentation validation.

## SF-08 — Dropdown Option Fetching Limit / Phase 7.4.3

- **Commit:** `297551bbbe33a9a32782c101549f9e2790350d24`.
- Final Vitest summary: **8 test files passed; 61 tests passed**.
- The final test command supplied **9 file paths**, while the available
  Vitest summary reported **8 test files**. The execution output does not
  explain this discrepancy; no cause is inferred here.
- Frontend TypeScript check: **passed**.
- File-scoped ESLint: **passed**.
- Prettier check: **passed**.
- `git diff --check`: **passed**.
- An earlier interim test attempt failed on a product-filter label
  association; the issue was corrected before the final passing run.
- **Evidence classification:** Historical final execution output; not rerun
  during the latest documentation updates.

---

## Phase 7.4.1 — Inventory UI Workflow Testing

- **Commit:** `7a7b513735dcd3dc0b74b3ff9f4781d0988906db`.
- Targeted frontend files:
  - `frontend/src/pages/InventoryPage.test.tsx`
  - `frontend/src/features/inventory/InventoryOperationDialog.test.tsx`
- Final targeted result: **2 test files passed; 22 tests passed**.
- Coverage includes receipt, issue, positive and negative adjustment,
  reorder-level updates, mutation refresh, permissions, validation,
  pending submission, and API/insufficient-stock error handling.
- A negative adjustment exceeding available stock was tested against a
  mocked HTTP 409 `INSUFFICIENT_STOCK` response. The displayed balance
  remained unchanged and no success message appeared.
- Frontend TypeScript check: **passed**.
- File-scoped ESLint: **passed**.
- Prettier check: **passed**.
- `git diff --check`: **passed**.
- **Evidence limitation:** Backend behavior was covered by existing
  integration-test evidence and was not rerun as part of this targeted
  frontend validation.
- **Evidence classification:** Historical targeted validation, committed.

## Phase 7.4.2 — Orders UI Workflow Testing

- **Commit:** `93f7566045fb493133031133f26e8e3a2246466e`.
- Targeted frontend files:
  - `frontend/src/pages/OrdersPage.test.tsx`
  - `frontend/src/features/orders/OrderFormDialog.test.tsx`
- Final targeted result: **2 test files passed; 18 tests passed**.
- Coverage includes draft creation/editing, confirmation, cancellation,
  relevant role behavior, inactive-product confirmation rejection,
  quantity validation, pending submission, error handling, and inventory
  query invalidation after confirmed-order changes.
- Frontend TypeScript check: `tsc -b --pretty false` — **passed**.
- File-scoped ESLint: **passed**.
- Prettier check: **passed**.
- `git diff --check`: **passed**.
- **Evidence limitation:** Order and inventory interaction at the UI layer
  used mocked API responses. Live database stock restoration was subsequently
  covered by Phase 7.4.4.
- **Evidence classification:** Historical targeted validation, committed.

## Phase 7.4.3 — Dropdown Option Fetching

- **Commit:** `297551bbbe33a9a32782c101549f9e2790350d24`.
- This is the same work item recorded under SF-08 above; it is not a separate
  set of additional tests.
- Final targeted result: **8 test files passed; 61 tests passed**.
- **Evidence classification:** Historical targeted validation, committed.

## Phase 7.4.4 — Full-stack E2E Smoke Workflow

### Windows E2E validation — 24 November 2026

- **Command:**

  ```powershell
  npm run test:e2e -- --workers=1
  ```

- Windows Job Object containment initialized successfully.
- Frontend environment isolation check passed before database provisioning.
- Database guard confirmed the test database was `stockflow_test_db`.
- A unique per-run schema was created:
  `stockflow_e2e_85f00f28ee0f4df68f26a5aecac24acf`.
- Migrations `001` and `002` were applied to the isolated schema.
- Demo seeding completed:
  - 3 users
  - 5 categories
  - 2 warehouses
  - 5 customers
  - 10 products
  - 20 new inventory rows
  - 20 seed-related opening stock movements
- The API started successfully on port `3301`.
- Vite frontend started successfully on port `5181`.
- API and frontend readiness checks passed.
- Playwright ran with one worker.
- Final Playwright result: **1 test passed**:
  `Orders full-stack smoke workflow › ADMIN creates, confirms, and cancels an order with real stock restoration`.
- The E2E scenario used the actual browser UI, backend API, and PostgreSQL
  test database; no MSW/mock API was used for this workflow.
- The scenario covers an ADMIN login, draft creation, order confirmation,
  stock reduction, cancellation, and stock restoration.

### Database and process cleanup verification

- The runner reported removal of schema
  `stockflow_e2e_85f00f28ee0f4df68f26a5aecac24acf`.
- A separate PostgreSQL query confirmed:

  ```json
  {
    "database_name": "stockflow_test_db",
    "schema_exists": false
  }
  ```

- A post-run Windows listener check reported:
  `NO_LISTENERS_3301_5181`.
- A process inspection found no matching E2E runner, Vite, Playwright,
  API, or seed Node.js processes.
- The historical test fixtures in the `public` schema were not deleted.
- No Docker volume reset was performed.

### Runner environment-isolation hardening

- `scripts/windows-job-host.ps1` was changed so child processes use the
  explicitly supplied environment rather than inheriting the complete
  PowerShell supervisor environment.
- The PowerShell host uses a minimal system environment for its preflight
  helper.
- `scripts/run-e2e.mjs` defines an explicit, portable frontend environment
  allowlist for Windows and POSIX environments.
- A frontend environment probe checks for backend/database credentials and
  runner-only variables before provisioning the E2E database schema.
- The runtime log reported:
  `[E2E] Frontend environment isolation verified.`
- `playwright.config.ts` uses `trace: "retain-on-failure"`.
- The passing run did not exercise a failure artifact; trace generation on an
  actual failed test remains unverified.

### Static and formatting checks after the latest changes

- `node --check scripts/run-e2e.mjs`: **passed**.
- PowerShell parser validation for `scripts/windows-job-host.ps1`:
  **passed**.
- Prettier checks for `scripts/run-e2e.mjs` and `playwright.config.ts`:
  **passed** after formatting.
- `git diff --check`: **passed**.
- Prettier checks for `docs/PROJECT_STATUS.md`, `docs/ROADMAP.md`, and
  `docs/KNOWN_ISSUES.md`: **passed** at their respective update points.
- `git diff --check`: **passed** after the documentation updates.

### Remaining limitations

- The E2E suite currently contains one ADMIN workflow, not a complete
  role-based E2E matrix.
- Sales/warehouse role-specific E2E workflows are not established.
- Insufficient-stock behavior is covered by targeted UI/backend tests but
  is not a separate full-stack E2E scenario.
- Browser-level token refresh/recovery is not separately established by this
  E2E scenario.
- SIGINT/SIGTERM interruption has not been injected and verified through a
  runtime E2E interruption test.
- A complete backend/frontend regression suite was not run during this
  E2E closeout.
- E2E execution in CI has not yet been verified.

- **Historical status at this pre-closeout checkpoint:** Locally Validated.
  The E2E workflow and runner environment-isolation changes passed targeted
  local Windows validation; the implementation and documentation closeout had
  not yet been committed at that time. The later implementation and
  documentation commit history is recorded below.

---

## Historical Phase 7.6 Local Validation Record — 9 December 2026

### Commands and results

- Root `npm run lint`: **passed**.
- Root `npm run format:check`: **failed** because Prettier included the
  intentionally untracked local `gemini.md`; the file was not read or changed.
- Root `npm run test:typecheck`: **passed**.
- Root `npm run typecheck`: **passed**.
- Root `npm test`: **passed — 142 tests** against the existing
  `stockflow_test_db`; setup verified migrations and restored fixtures without
  resetting the database.
- Root `npm run build`: **passed**.
- Frontend `npm run lint`: **passed**.
- Frontend `npm run test:coverage`: **passed — 35 files / 305 tests**;
  statements 85.45%, branches 85.28%, functions 80.13%, lines 87.05%.
- Frontend `npm run build`: **passed**.
- `npm run test:e2e -- --workers=1`: **passed — 1 test**; isolated schema,
  readiness, cleanup, and Windows containment succeeded.
- `docker compose config --quiet`: **passed**.
- `docker compose build api`: **passed**. Existing PostgreSQL/API containers
  were healthy; `/api/v1/health` and `/api/v1/ready` returned HTTP 200, with
  readiness reporting database `ok`. No volume reset or destructive migration
  was performed.
- Root and frontend `npm ls --depth=0`: **passed** with no invalid,
  extraneous, or missing packages.
- Root/frontend `npm audit --json`: each reported 1 critical and 9 moderate
  development-tree findings. Root `npm audit --omit=dev --json`: **0
  vulnerabilities**. No audit fix or dependency update was run.
- GitHub CLI/remote CI inspection: **not available** because `gh` is not
  installed/authenticated.

### Closeout conclusion

No verified code regression or production dependency vulnerability was found.
At the time of this historical record, the root format command was affected by
the intentionally untracked `gemini.md`, and remote CI evidence was still
unavailable through the GitHub CLI. The separate closeout below records that
the five-document Prettier check passed and that remote evidence was later
obtained through Run #48. Existing business/security decisions and limited
role-based E2E coverage remain deferred separately.

---

## Phase 7.6 Final Documentation Closeout — 9 December 2026

### Historical implementation evidence

- SF-09: `56ada96e8fb7c76fd04efbbd1ac0fb2305e1ecb4` — master-data lifecycle,
  inactive-resource behavior, stock clearance, and related integration tests.
- SF-11: `c55120e3da5a7cb6ca21a0de7d5e264b11536b39` — modal accessibility
  lifecycle and keyboard/focus tests.
- SF-12: `b048817286c3a4fc8a1618d31b4bc6db413d7504` — retained-data/refetch
  error visibility and retry messaging.
- SF-13: implementation behavior is covered by SF-09 tests, but no business
  decision or acceptance is recorded in [DECISIONS.md](./DECISIONS.md).
- SF-14: HEAD `17619ce36885b00d895bef27a4e6c9e5fb8865a1` includes part of the
  frontend/category cleanup; the full acceptance criteria remain open.

### Git state

- Local branch: `main`.
- HEAD: `17619ce36885b00d895bef27a4e6c9e5fb8865a1`.
- `origin/main` matches HEAD.
- At this historical checkpoint, the five documentation files in that
  closeout were local uncommitted changes; they were subsequently committed
  with the final closeout in `092d43d36d24d9c4affbbc19363b266b04bfa525`.
- `gemini.md` is an untracked local file outside the requested scope.

### Remote GitHub Actions evidence

- Workflow: **StockFlow CI**.
- Run: **#48** — https://github.com/zeineddinbachtiar/Stockflow/actions/runs/48112213085.
- Commit: `17619ce36885b00d895bef27a4e6c9e5fb8865a1`.
- Result: **Success**.
- **Quality, Tests and Docker Build:** ESLint, Prettier, TypeScript checks,
  backend build, production dependency audit, integration tests, Playwright
  browser E2E, Docker Compose validation, and Docker image build passed.
- **Frontend Quality, Tests and Build:** frontend ESLint, tests with coverage,
  and frontend build passed.

### Local Docker evidence

- Docker Engine and Compose were active.
- `docker compose config --quiet`: **passed**.
- `docker compose build api`: **passed**.
- API and PostgreSQL containers were healthy.
- Health and readiness endpoints returned HTTP 200; database readiness was
  `ok`.
- No volume reset or destructive migration was performed.

### Documentation and dependency checks

- `npx prettier --check README.md docs/KNOWN_ISSUES.md docs/PROJECT_STATUS.md docs/ROADMAP.md docs/VALIDATION_LOG.md`: **passed** — all five files use Prettier code style.
- Production dependency audit `npm audit --omit=dev`: **passed in CI**.
- Development dependency audits still report **1 critical and 9 moderate**
  findings and require follow-up; the complete dependency tree is not free of
  vulnerabilities.

### Remaining validation boundaries

- The browser E2E evidence is one ADMIN order-lifecycle smoke workflow, not a
  full role-based Sales/Warehouse E2E matrix.
- SIGINT/SIGTERM interruption behavior remains untested.
- Targeted validation is not full coverage and does not close SF-13 or all
  SF-14 acceptance criteria.

---

## Historical Validation Evidence — 14 December 2026 (CI Run #55)

### GitHub Actions CI Run #55

- **Historical checkpoint:** This was the latest verified CI result on
  14 December 2026; it was later superseded by Run #56 and then Run #57.
- **Commit:** `87536f094c1596bbf108c26119a115393447041c`.
- **URL:** https://github.com/zeineddinbachtiar/Stockflow/actions/runs/49320929491.
- **Backend:** 181 integration tests passed; 0 failed.
- **Frontend:** 35 test files and 317 tests passed; 0 failed.
- **Frontend CI coverage:** Statements 86.68%, branches 85.09%, functions
  81.89%, lines 88.23%.
- **CI dependency audit:** `npm audit --omit=dev` reported zero vulnerabilities.
  This is the production-dependency audit only; CI did not perform a full
  development-dependency audit.
- **CI jobs:** Backend Quality, Tests and Docker Build succeeded. Frontend
  Quality, Tests and Build succeeded.
- **CI E2E:** One ADMIN order lifecycle passed. It covered draft creation,
  confirmation, stock deduction, cancellation, and stock restoration. This does
  not establish a full Sales/Warehouse role-based E2E matrix.
- **CI Docker:** Docker Compose validation passed and the API Docker image build
  passed.

### 2. Local validation evidence

The following are results from previously supplied local execution logs, not
commands rerun during this documentation task:

- Root and frontend full dependency audits reported zero vulnerabilities after
  dependency updates.
- Root and frontend lint passed.
- Root application typecheck passed.
- Root test typecheck passed.
- Root build passed.
- Frontend coverage run passed with 35 test files and 317 tests.
- Frontend build passed.
- Tracked-file Prettier checks passed across 237 tracked files.

**Local frontend coverage:** Statements 86.68%, branches 84.88%, functions
81.89%, lines 88.23%. The local 84.88% branch coverage is separate from the
CI 85.09% branch coverage; neither result replaces the other.

### 3. Historical local Docker evidence — 9 December 2026

- `docker compose config --quiet` passed.
- `docker compose build api` passed.
- Existing PostgreSQL and API containers were healthy.
- `/api/v1/health` and `/api/v1/ready` returned HTTP 200.
- Readiness reported database `ok`.
- No volume reset or destructive migration was performed.

### 4. Historical dependency findings

The 9 December record identified full root/frontend audit findings in
development tooling. Dependency updates were subsequently committed in
`2394f6c5b71397000b4f6be11260e610cb697242`. Later local full root/frontend
audits reported zero vulnerabilities. CI Run #55 verified the production
dependency audit only.

### 5. Validation boundaries

- Coverage thresholds are not currently enforced as a CI acceptance gate.
- A passing targeted E2E scenario does not imply complete browser coverage.
- Sales/Warehouse browser E2E coverage is not established.
- Browser-level refresh/recovery is not separately established by the current
  E2E scenario.
- SIGINT/SIGTERM interruption testing has not been established.
- Documentation-only validation does not require rerunning application tests,
  lint, typecheck, or build.
- No historical command is represented as rerun during this documentation task.

## Historical GitHub Actions CI Run #56 — 16 December 2026

- **Commit:** `146092f11541430ac896db0ebc87a9fd10b6ff2b`
  (`docs: update project status and documentation`).
- **Result:** Both CI jobs succeeded.
- **Official Actions run:** https://github.com/zeineddinbachtiar/Stockflow/actions/runs/49761968143.
- **Historical evidence boundary:** At the time of this entry, Run #56 verified
  the committed documentation baseline at `146092f`; it did not verify the
  follow-up correction then under review. Run #57 below superseded it at that
  historical checkpoint; Run #58 is the current latest CI evidence.

## Historical Phase 7 Documentation Closeout Checkpoint — 16 December 2026

### Git and CI baseline

- Before that documentation update, branch `main` and `origin/main` matched at
  HEAD `1207ce11bae9f9828fba1339d33312a4d3993f86`
  (`docs: reconcile project status after closeout`); the tracked worktree was
  clean. Existing untracked files were preserved.
- GitHub Actions Run #57 completed successfully for that HEAD. The run started
  at `2026-12-16T10:17:42Z`; both jobs and all reported steps succeeded.
- Official Actions run:
  https://github.com/zeineddinbachtiar/Stockflow/actions/runs/49773245574.
- The backend/Docker job passed dependency installation, production dependency
  audit, integration tests, the ADMIN browser E2E smoke, Compose validation,
  and Docker image build. The frontend job passed installation, ESLint, tests
  with coverage, and build. No Run #57 test counts or coverage percentages are
  claimed here.
- CI's `npm audit --omit=dev` checks production dependencies only. The full
  root and frontend audits below are separate local results.

### Phase 7.1 dependency/database verification

- Runtime: Node `v22.19.0`, npm `10.9.3`; root manifest requires Node
  `>=22.13.0`. Frontend declares no separate engine requirement.
- Root and frontend `package.json` root lock metadata matched; both lockfiles
  use lockfile version 3.
- From repository root, `npm ls --depth=0`: **exit 0**, no missing, invalid,
  or extraneous dependencies.
- From repository root, full `npm audit`: **exit 0**, `found 0 vulnerabilities`.
- From `frontend`, `npm ls --depth=0`: **exit 0**, no missing, invalid, or
  extraneous dependencies.
- From `frontend`, full `npm audit`: **exit 0**, `found 0 vulnerabilities`.
- `docker compose config --quiet`: **exit 0**.
- The migration-runner integration evidence in CI covers ordered discovery,
  migrations `001`–`005` on a fresh isolated schema, repeated-run
  idempotence, rollback on failure, advisory-lock serialization, existing-row
  preservation while upgrading, session-data backfill, and an already-current
  schema remaining unchanged.
- The test evidence exercises the migration runner on fresh/isolated schemas;
  it does not claim that the Docker first-volume initialization script was
  executed in this final verification. The initialization script and Compose
  role configuration were inspected, and Compose configuration validation
  passed. No development database or existing Docker volume was reset.

### Phase 7.3 and remaining phase acceptance

- SF-01 through SF-06 acceptance was reviewed against committed
  implementation/tests; all six commits are ancestors of the verified HEAD.
- Run #57 passed integration and frontend test jobs. No per-suite test counts
  are inferred from the job summary.
- Phase 7.3 is accepted as **Committed**. The unverified exact numbered
  subphase mapping for SF-01, SF-02, and SF-06 is not an acceptance blocker.
- The project owner approved the portfolio/demo product and architecture risk
  dispositions recorded in [DECISIONS.md](./DECISIONS.md) on 16 December 2026.
- At this checkpoint, Phase 7.5 and Phase 7.6 were recorded as **Locally
  Validated** because the final documentation update had not yet been
  committed. This was the status at that time; commit
  `092d43d36d24d9c4affbbc19363b266b04bfa525` subsequently completed and
  committed the final documentation/frontend cleanup and Phase 7 closeout.

### Documentation checks for this closeout

- File-scoped Prettier check on the six approved files: **passed**.
- `git diff --check`: **passed**.
- No source changes were made. Application tests, typechecks, lint, and builds
  were not rerun because this closeout changes documentation only; Run #57 is
  the verified CI evidence for the code baseline.

## Post-Commit Phase 7 Documentation Reconciliation — 16 December 2026

- **Commit:** `092d43d36d24d9c4affbbc19363b266b04bfa525`
  (`docs: finalize phase 7 project closeout`).
- **Push:** The commit was pushed to `origin/main`.
- **GitHub Actions:** Run #58 result: `completed / success` for this commit:
  https://github.com/zeineddinbachtiar/Stockflow/actions/runs/49797382572.
  Both jobs succeeded and all reported steps passed.
- **Quality, Tests and Docker Build:** ESLint and formatting checks; test
  TypeScript and application TypeScript checks; application build; production
  dependency audit; integration tests; Playwright Chromium installation;
  full-stack browser E2E; Docker Compose validation; and Docker image build.
- **Frontend Quality, Tests and Build:** frontend ESLint; frontend tests with
  coverage; and frontend production build.
- No test counts or coverage percentages are inferred from the CI summary.
  These are CI results, not application test, lint, typecheck, or build
  commands rerun locally during this documentation work.
- **Docker first-volume boundary:** The migration-runner tests, Docker Compose
  configuration validation, Docker image build, and configuration inspection
  each provide evidence for their respective scope. The Docker first-volume
  initialization script was not executed directly in this final verification;
  fresh-volume first-boot initialization is therefore not claimed as tested.
- **Phase status:** Phase 7.5, Phase 7.6, and SF-14 are **Committed** in
  `092d43d36d24d9c4affbbc19363b266b04bfa525`. Phase 7.0 and Phase 7.2 retain
  their prior **Locally Validated** status and evidence.
- **This post-commit documentation correction:** Documentation checks below
  apply to the current worktree changes only; these changes remain unstaged and
  uncommitted as required. No source code was changed.
- `git diff --check`: **passed**.
- `npx prettier --check README.md docs/PROJECT_STATUS.md docs/ROADMAP.md docs/KNOWN_ISSUES.md docs/VALIDATION_LOG.md`: **passed**.

## Validation Rules and Evidence Classification

- A targeted test result applies only to the named files, commands, and
  scenarios. It must not be represented as a full suite result.
- Historical results remain historical unless a new execution is recorded.
- A locally passing E2E workflow does not imply that the same workflow passes
  in CI or on every operating system.
- Database isolation must be verified against the actual database identity
  and the exact run-specific schema.
- Process cleanup must be checked independently of the runner's success
  message whenever the test process starts local services.
- Do not delete historical fixtures, reset database volumes, or remove stale
  test schemas automatically as a shortcut.
- SIGINT/SIGTERM behavior must remain marked unverified until it has been
  exercised through runtime interruption tests.
- A validation entry does not establish a Git commit. Only a verified commit
  changes a work item to **Committed**.
- Phase-level completion requires all phase acceptance criteria to be
  supported by evidence; completing an individual issue does not close the
  entire phase.
