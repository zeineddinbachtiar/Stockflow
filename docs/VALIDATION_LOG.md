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

- **Status:** Locally Validated. The E2E workflow and latest runner
  environment-isolation changes passed targeted local Windows validation.
  The implementation and documentation closeout remain uncommitted.

---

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
