# StockFlow Known Issues and Work Register

This register preserves resolved work for traceability and keeps incomplete work visible. Priorities are retained from the source audit where available; additional findings without an approved priority are marked **Unassigned** rather than guessed.

Statuses follow the project ledger vocabulary:

- **Planned**
- **In Progress**
- **Implemented**
- **Locally Validated**
- **Committed**

For SF-09 through SF-14, initial findings are from _StockFlow Source Audit & Recovery Plan_ (17 November 2026), Section 5. Current implementation status is distinguished from the original audit finding.

---

## SF-01 — Reversible Product Lifecycle

- **Priority:** P1 runtime/business-risk work; exact issue priority was not independently recorded.
- **Problem:** Product deactivation needed to be reversible and safe while inventory and draft/confirmed orders could still reference the product.
- **Evidence:** [product service](../src/services/product.service.ts), [product repository](../src/repositories/product.repositories.ts), [product controller](../src/controllers/product.controller.ts), [lifecycle integration tests](../tests/integration/product-lifecycle.test.ts), [inventory integration tests](../tests/integration/inventory.test.ts), [order integration tests](../tests/integration/order.test.ts), and the approved decision in [DECISIONS.md](./DECISIONS.md).
- **Impact:** Incorrect inactive-product handling could block legitimate clearance or permit invalid receipts, adjustments, or orders.
- **Acceptance/resolution:** Approved inactive-product restrictions, clearance without negative balances or empty-row creation, reactivation authorization, order validation, and cancellation stock restoration.
- **Status:** **Committed** — `827827bd374bd40f112718007446b8c159c1d9e2`.

## SF-02 — Category Detail & Product Filtering

- **Priority:** Unverified.
- **Problem:** Category detail and end-to-end `categoryId` product filtering were missing or inconsistent.
- **Evidence:** [product API implementation](../src/repositories/product.repositories.ts), [product types and validator](../src/types/product.types.ts), [CategoryDetailPage](../frontend/src/pages/CategoryDetailPage.tsx), and [integration tests](../tests/integration/master-data.test.ts).
- **Impact:** Users could not reliably inspect products belonging to a category; counts and result pages could disagree.
- **Acceptance/resolution:** Category detail, validated `categoryId` filtering through SQL, consistent data/count filters with pagination, UI states, and OpenAPI parity.
- **Status:** **Committed** — `2c6f8f1a0f6c20f5fa1d2d9820dd5b5a56f46368`.

## SF-03 — Database Migration Runner

- **Priority:** P1 reliability work; exact issue priority was not independently recorded.
- **Problem:** Existing SQL migrations needed an explicit, safe application runner for fresh and existing databases.
- **Evidence:** [migration runner](../scripts/migrate.mjs), [runner tests](../tests/integration/migration-runner.test.ts), and [migration SQL](../database/migrations).
- **Impact:** Untracked schema changes or unsafe resets could make deployments inconsistent or risk existing data.
- **Acceptance/resolution:** Version discovery, transactional/idempotent execution, advisory locking, failure rollback, existing-data preservation, and documented manual invocation.
- **Status:** **Committed** — `263cdec87210b2b8f84db77bd26dd5e5e04d6f6e`.

## SF-04 — Authentication Session Recovery

- **Priority:** P1 runtime/authentication work; exact issue priority was not independently recorded.
- **Problem:** An expired access token could cause a stored session to be discarded even when its refresh token remained usable.
- **Evidence:** [AuthContext](../frontend/src/context/AuthContext.tsx), [AuthContext tests](../frontend/src/context/AuthContext.test.tsx), [API client](../frontend/src/lib/api.ts), and [API client tests](../frontend/src/lib/api.test.ts).
- **Impact:** Users could be signed out unnecessarily or protected content could render before session recovery completed.
- **Acceptance/resolution:** Startup refresh for expired access tokens, token-rotation persistence, transient-failure retention/retry, and no duplicate startup refresh.
- **Status:** **Committed** — `934ac09c9857be11bc21c604f76389b79fdd3527`.

## SF-05 — API Refresh/Retry Error Propagation

- **Priority:** P1 runtime/authentication work; exact issue priority was not independently recorded.
- **Problem:** Refresh and authenticated retry paths needed to distinguish definitive rejection from network/server failure and preserve the original error.
- **Evidence:** [API client](../frontend/src/lib/api.ts), [AuthContext](../frontend/src/context/AuthContext.tsx), [API client tests](../frontend/src/lib/api.test.ts), and [AuthContext tests](../frontend/src/context/AuthContext.test.tsx).
- **Impact:** Transient errors could be misreported as unauthorized responses, sessions could be lost, or retries could loop.
- **Acceptance/resolution:** Correct 401 handling, propagation of network/5xx errors, bounded retry, concurrent refresh deduplication, and no refresh on public endpoints.
- **Status:** **Committed** — `fb732544a98adb8bf3f8b1f697e954e5dc63fcf7`.

## SF-06 — OpenAPI Parity

- **Priority:** Unverified.
- **Problem:** Authentication endpoint documentation did not fully match the implemented request, response, security, and error contracts.
- **Evidence:** [OpenAPI document](../src/docs/openapi.json) and [documentation integration tests](../tests/integration/docs.test.ts).
- **Impact:** API consumers could rely on undocumented or incorrect authentication behavior.
- **Acceptance/resolution:** Document actual refresh/logout behavior, token fields, response schemas, status codes, security requirements, and errors; verify the affected contract with tests.
- **Status:** **Committed** — `960372bff0ca76a3cc09df7fd949e045f35e9f11`.

## SF-07 — Project Progress Ledger

- **Priority:** Unverified.
- **Problem:** No evidence-based project status, roadmap, known-issue, and validation ledger was present under `docs/`.
- **Evidence:** At audit start, `docs/` contained only [DECISIONS.md](./DECISIONS.md).
- **Impact:** Project completion, blockers, historical validation, and next actions were difficult to reconcile.
- **Acceptance/resolution:** Add and review `PROJECT_STATUS.md`, `ROADMAP.md`, `KNOWN_ISSUES.md`, and `VALIDATION_LOG.md`; preserve existing decisions and verify Git references and working-tree scope.
- **Status:** **Committed** — `54ca8d041de007f85274ed27c30b5328a17d28ed`. The original ledger creation is committed. Subsequent status synchronization is documentation maintenance and does not reopen SF-07.

## SF-08 — Dropdown Option Fetching Limit

- **Priority:** Unverified.
- **Problem:** API-backed dropdowns initially fetched at most 100 options, hiding records beyond that page.
- **Evidence:** [LoadMoreOptions](../frontend/src/components/ui/LoadMoreOptions.tsx), [InventoryPage](../frontend/src/pages/InventoryPage.tsx), [OrdersPage](../frontend/src/pages/OrdersPage.tsx), [ProductsPage](../frontend/src/pages/ProductsPage.tsx), [StockMovementsPage](../frontend/src/pages/StockMovementsPage.tsx), [order option tests](../frontend/src/pages/OrdersPage.test.tsx), [category option tests](../frontend/src/pages/ProductsPage.test.tsx), and [movement option tests](../frontend/src/pages/StockMovementsPage.test.tsx).
- **Impact:** Users could not select otherwise available products, customers, warehouses, or categories after the first page.
- **Acceptance/resolution:** Paginate on demand, use server-side product search where supported, preserve selected values, and expose next-page errors/retry without loading all records at once.
- **Status:** **Committed** — `297551bbbe33a9a32782c101549f9e2790350d24`.

## SF-09 — Inconsistent Master-Data Archive and Reactivation Lifecycle

- **Priority:** P2.
- **Problem:** The initial audit found inconsistent inactive-resource discovery and reactivation across warehouses, categories, and products.
- **Initial audit finding:** A warehouse reactivation endpoint and frontend API wrapper existed, but there was no inactive listing or reactivation UI. Category and product reactivation endpoints were absent at that time. Active products could remain in inactive categories, while order confirmation checked product activity only.
- **Initial current-state note:** Before commit `56ada96e8fb7c76fd04efbbd1ac0fb2305e1ecb4`, warehouse/category lifecycle and inactive-resource behavior were incomplete as described by the audit. The following implementation and evidence update records the post-commit state.
- **Impact:** The historical audit identified inconsistent inactive-resource management and unclear cross-entity behavior; the committed implementation now covers the recorded API/test scope, while the role-based browser matrix and SF-13 policy remain outside its acceptance.
- **Acceptance:** Historical acceptance required consistent lifecycle behavior and safe stock/order handling; the verified commit and integration tests support that scope. Category policy acceptance remains SF-13.
- **Current implementation:** Commit `56ada96e8fb7c76fd04efbbd1ac0fb2305e1ecb4` standardizes API lifecycle behavior for products, warehouses, and categories. It covers inactive listing/reactivation, inactive-resource guards, controlled stock clearance, draft-order preservation, and cancellation restoration. The current frontend exposes the corresponding inactive management flows. Category deactivation preserves active products and their associations; its business-policy question remains SF-13.
- **Evidence:** Commit `56ada96e8fb7c76fd04efbbd1ac0fb2305e1ecb4`; [master-data integration tests](../tests/integration/master-data.test.ts); [product lifecycle integration tests](../tests/integration/product-lifecycle.test.ts); [warehouse service](../src/services/warehouse.service.ts); [category service](../src/services/category.service.ts); [inventory service](../src/services/inventory.service.ts); and [order service](../src/services/order.service.ts).
- **Remaining limitation:** The API and tests establish behavior, but this issue does not establish a complete role-based browser matrix. Category policy remains intentionally unresolved under SF-13.
- **Status:** **Committed** — `56ada96e8fb7c76fd04efbbd1ac0fb2305e1ecb4`; category business policy remains open under SF-13.

## SF-10 — Incomplete Operational Frontend Workflow Tests

- **Priority:** P2.
- **Problem:** Operational frontend coverage did not establish complete inventory and order workflows, and a full-stack E2E workflow was absent.
- **Initial audit finding:** Inventory UI tests did not clearly establish complete issue, adjustment, and reorder-level flows. Orders UI tests lacked the complete draft-create/edit/confirm/cancel lifecycle. No Playwright or Cypress full-stack workflow was found.
- **Current implementation — Inventory:** Inventory page and operation dialog tests now cover receipt, issue, positive/negative adjustment, reorder-level updates, mutation refresh, relevant role permissions, validation, pending submission, and API/insufficient-stock errors. The targeted run passed 22 tests across the two test files; the implementation was committed in `7a7b513735dcd3dc0b74b3ff9f4781d0988906db`.
- **Current implementation — Orders:** Orders page and form tests now cover draft creation/editing, confirmation, cancellation, relevant stock-query invalidation, role behavior, inactive-product confirmation rejection, validation, pending submission, and error states. The targeted run passed 18 tests across the two test files; the implementation was committed in `93f7566045fb493133031133f26e8e3a2246466e`.
- **Current implementation — Full-stack E2E:** `tests/e2e/orders-workflow.spec.ts` exercises one ADMIN browser workflow using the real frontend, API, and PostgreSQL test database. It creates a draft order, confirms it, verifies stock reduction, cancels it, and verifies stock restoration and stock movement records. The test does not establish a complete role-based E2E matrix.
- **Latest E2E validation:** On 24 November 2026, `npm run test:e2e -- --workers=1` reported **1 test passed** on Windows. The runner verified `stockflow_test_db`, created a unique schema, applied migrations, seeded fixtures, started the API and frontend, and removed the schema after the test. A separate PostgreSQL query confirmed that the schema no longer existed. No listeners remained on ports 3301 and 5181, and no matching E2E/API/frontend Node.js processes were found.
- **Runner hardening:** Windows Job Object containment, frontend environment isolation, per-run schema ownership, and post-run cleanup are included in the locally validated runner. The frontend environment isolation probe passed before database provisioning. Playwright trace is configured to be retained on failure.
- **Evidence:** [InventoryPage tests](../frontend/src/pages/InventoryPage.test.tsx), [InventoryOperationDialog tests](../frontend/src/features/inventory/InventoryOperationDialog.test.tsx), [OrdersPage tests](../frontend/src/pages/OrdersPage.test.tsx), [OrderFormDialog tests](../frontend/src/features/orders/OrderFormDialog.test.tsx), [E2E workflow](../tests/e2e/orders-workflow.spec.ts), [E2E runner](../scripts/run-e2e.mjs), [Windows process-tree helper](../scripts/process-tree.mjs), [Windows Job Object host](../scripts/windows-job-host.ps1), and [Windows native helper](../scripts/windows-job-native.cs).
- **Remaining limitations:** Only one ADMIN E2E workflow is covered. Sales/warehouse role workflows, insufficient-stock E2E behavior, login refresh/recovery through the browser, and SIGINT/SIGTERM runtime interruption are not established by this E2E scenario. CI confirms this same focused workflow, not a role-based matrix.
- **Impact:** Operational UI or integration regressions can escape coverage outside the tested flows; targeted E2E evidence is not full coverage.
- **Acceptance:** Keep the focused inventory and order UI workflows; retain the full-stack ADMIN smoke workflow; verify environment and database isolation; keep cleanup bounded and safe; and document the limits of the single E2E scenario. Additional role-specific E2E cases should be added only when they cover integration risks not already protected by backend integration and frontend tests.
- **Status:** **Locally Validated** — 7.4.1 and 7.4.2 are committed; 7.4.4 is supported by local evidence and CI Run #48. The full role-based E2E matrix remains open.

## SF-11 — Modal Lifecycle and Accessibility Gaps

- **Priority:** P2.
- **Problem:** Modal lifecycle and keyboard accessibility are inconsistent across shared and detail dialogs.
- **Initial audit finding:** The key handler was attached to the dialog rather than a document-level focus boundary; programmatic focus escape was not fully restored; Escape could close during submission despite disabled close controls; some detail dialogs duplicated `role="dialog"` markup.
- **Current implementation:** Commit `c55120e3da5a7cb6ca21a0de7d5e264b11536b39` completes the shared modal lifecycle hardening: document-level focus handling, per-entry focus restoration, body-overflow restoration, nested/StrictMode cleanup, and Escape behavior respecting disabled close state. Added tests cover accessibility attributes, focus escape/restoration, Tab, nested modals, unmount cleanup, and pending close behavior.
- **Evidence:** [useModalDialog](../frontend/src/components/ui/useModalDialog.ts), [ModalDialog](../frontend/src/components/ui/ModalDialog.tsx), [ConfirmDialog](../frontend/src/components/ui/ConfirmDialog.tsx), [ModalDialog tests](../frontend/src/components/ui/ModalDialog.test.tsx), [OrdersPage](../frontend/src/pages/OrdersPage.tsx), and [CustomersPage](../frontend/src/pages/CustomersPage.tsx).
- **Impact:** Keyboard users can lose modal focus or dismiss an in-flight operation unexpectedly; duplicated dialog implementations can diverge.
- **Acceptance:** Use a consistent modal primitive with a reliable focus boundary and restoration, configurable Escape behavior that respects pending mutations, accessible background behavior, and keyboard tests for focus escape, Tab, Escape, and pending-submit cases.
- **Status:** **Committed** — `c55120e3da5a7cb6ca21a0de7d5e264b11536b39`.

## SF-12 — Stale-Data Errors Can Be Hidden

- **Priority:** P2.
- **Problem:** A failed refetch can leave previous page/filter data visible without clearly warning the user that it is stale.
- **Initial audit finding:** Queries using `placeholderData: (previousData) => previousData` could retain prior results while list errors were rendered only when the result list was empty.
- **Current implementation:** Commit `b048817286c3a4fc8a1618d31b4bc6db413d7504` distinguishes initial errors from retained-data/refetch errors across dashboard and operational list/dropdown consumers, and adds visible retry messaging while cached data remains available.
- **Evidence:** [InventoryPage](../frontend/src/pages/InventoryPage.tsx), [OrdersPage](../frontend/src/pages/OrdersPage.tsx), [ProductsPage](../frontend/src/pages/ProductsPage.tsx), [CategoriesPage](../frontend/src/pages/CategoriesPage.tsx), [CustomersPage](../frontend/src/pages/CustomersPage.tsx), [WarehousesPage](../frontend/src/pages/WarehousesPage.tsx), and [StockMovementsPage](../frontend/src/pages/StockMovementsPage.tsx).
- **Impact:** Users may mistake old-page or old-filter results for the requested current data and may not know a refresh failed.
- **Acceptance:** Distinguish initial-load and background/refetch errors, show an explicit stale-data warning when prior data is retained, and avoid presenting prior-page/filter results as current without clear indication.
- **Status:** **Committed** — `b048817286c3a4fc8a1618d31b4bc6db413d7504`.

## SF-13 — Category Deactivation Policy with Active Products Is Undefined

- **Priority:** P2.
- **Problem:** The business rule for deactivating a category that contains active products is undefined.
- **Initial audit finding:** Active products in inactive categories remained usable in orders; order confirmation validated product status but not category status.
- **Current implementation:** Commit `56ada96e8fb7c76fd04efbbd1ac0fb2305e1ecb4` and its tests preserve active products when their category is deactivated, reject new assignments to inactive categories, and allow reassignment to an active category. `docs/DECISIONS.md` records no approved business policy for whether this behavior is the final product rule.
- **Evidence:** [category service](../src/services/category.service.ts), [category repository](../src/repositories/category.repositories.ts), [product service](../src/services/product.service.ts), and [order service](../src/services/order.service.ts).
- **Impact:** The category's inactive status does not prevent an already associated active product from being selected or confirmed in an order. Changing this behavior without a decision could unexpectedly block transactions or alter related products.
- **Acceptance:** Decide and document whether category deactivation is blocked while active products exist, archives related products, or only removes the category from new selections; then implement and test the chosen rule without assuming cascade behavior.
- **Status:** **Unresolved** — implementation exists, but acceptance is not proven because no business decision is recorded in [DECISIONS.md](./DECISIONS.md).

## SF-14 — Documentation and Frontend Cleanup

- **Priority:** P3.
- **Problem:** Project and frontend documentation/metadata and small cleanup items remain inconsistent or incomplete.
- **Initial audit finding:** The audit identified incomplete root/frontend README coverage, stale authentication documentation, generic `frontend/index.html` language/title, apparently unused assets, duplicate comments, and potentially duplicated test-database migration verification.
- **Current implementation:** HEAD `17619ce36885b00d895bef27a4e6c9e5fb8865a1` includes frontend favicon/category documentation cleanup, and this closeout updates the root README's CI/E2E claims. The frontend README remains the Vite template, authentication guidance and frontend metadata remain incomplete, and the asset/comment/test-setup findings still require separate verification.
- **Additional documentation concern:** The README previously contained stale statements that Playwright E2E was not run in GitHub Actions. Those claims are corrected against the workflow and CI run #48; the E2E scope remains one ADMIN smoke workflow.
- **Evidence:** [root README](../README.md), [frontend README](../frontend/README.md), [frontend HTML entry](../frontend/index.html), [frontend assets](../frontend/src/assets), [test DB setup](../scripts/setup-test-db.mjs), and [CI workflow](../.github/workflows/ci.yml).
- **Impact:** Contributors may follow generic or incomplete setup/auth guidance; browser metadata may not identify the application; project status may overstate CI coverage; unverified cleanup could remove referenced assets or useful checks.
- **Acceptance:** Complete the root and frontend README content (including actual auth/session behavior), set accurate frontend language/title, align CI claims with actual workflow coverage, verify asset/comment references before removing anything, and retain only necessary test-database verification. Validate cleanup without changing runtime behavior.
- **Status:** **In Progress** — HEAD `17619ce36885b00d895bef27a4e6c9e5fb8865a1` contains the frontend/category cleanup commit, and this closeout aligns README and status records. Other original cleanup acceptance criteria remain open; SF-14 is not complete.

---

## Additional Security and Architecture Review Observations

The following observations were identified during the subsequent source review. They are not assigned SF identifiers or priorities because their final scope depends on product policy, deployment model, and explicit security decisions. They must not be silently treated as resolved by SF-04 or SF-05.

### A. Public Registration and User Administration

- **Observation:** The public registration endpoint creates users with the `SALES_STAFF` role. No invitation or administrator approval requirement is established in the reviewed flow.
- **Access implication:** A registered sales user can access customer and inventory operations allowed by the `SALES_STAFF` role. The reviewed customer routes do not establish per-sales customer ownership restrictions.
- **Administration gap:** No complete user-management API was found for administrators to list users, change roles, or deactivate accounts.
- **Risk:** If the deployment is intended for an internal organization, unrestricted self-registration and broad shared customer access may not match the intended security boundary.
- **Required decisions:** Decide whether registration is public, invite-only, or administrator-controlled; whether customers are shared or owned by a sales user; and which user-management actions administrators require.
- **Status:** **Open — policy and access-boundary decisions required.** Do not disable registration or add ownership restrictions without confirming the intended product model.

### B. Refresh-Session Hardening

- **Observation:** Refresh tokens are rotated, but the reviewed implementation does not establish reuse detection that revokes a session when an already-rotated token is presented again.
- **Observation:** The refresh lifetime is sliding. No separate absolute session lifetime was established in the reviewed flow.
- **Observation:** No scheduled or explicit expired-session cleanup workflow was established by the reviewed source.
- **Frontend consideration:** Access and refresh tokens are stored in `sessionStorage`. This makes them accessible to JavaScript executing in the application origin; an XSS vulnerability could therefore expose them.
- **Enumeration consideration:** Registration returns a distinct conflict response for an already-registered email address.
- **Risk:** A stolen old refresh token may be rejected without invalidating the active token family; sessions may remain refreshable longer than intended; and token exposure or account enumeration may increase attack opportunities.
- **Required decisions:** Define refresh-token reuse response, absolute session lifetime, expired-session cleanup, browser token storage strategy, and registration response/rate-limiting policy.
- **Relationship to existing work:** SF-04 and SF-05 address session restoration and refresh/retry error propagation. They do not establish all the additional security controls listed here.
- **Status:** **Open — security policy and implementation review required.**

### C. Transaction Error Preservation

- **Observation:** Transaction handling is implemented in multiple services with repeated begin/commit/rollback blocks. The reviewed order-service rollback path does not consistently preserve the original operation error if rollback itself fails.
- **Risk:** A rollback failure may obscure the original business/database error, making diagnosis less reliable.
- **Potential improvement:** Introduce a shared transaction helper only if it preserves the current transaction semantics, lock order, and error propagation.
- **Status:** **Open — technical debt; no broad refactor approved.**

### D. Duplicate Warehouse Locking Helper

- **Observation:** `lockActiveWarehouse` logic appears in both inventory and order repositories.
- **Risk:** Future changes to warehouse locking or active-state behavior could diverge between the two implementations.
- **Potential improvement:** Consolidate the helper after confirming the repository boundaries and transaction-client requirements.
- **Status:** **Open — maintainability improvement, not a confirmed runtime defect.**

### E. Database Timeout Configuration

- **Observation:** The PostgreSQL pool has a finite connection limit and connection timeout, but the reviewed configuration does not establish explicit `statement_timeout` or `lock_timeout` values.
- **Risk:** Long-running statements or lock waits may consume connections and delay other requests.
- **Required work:** Review expected request duration, transaction behavior, and deployment environment before selecting timeout values. Do not choose arbitrary limits without workload evidence.
- **Status:** **Open — operational hardening review required.**

### F. Order Price Snapshot Policy

- **Observation:** The order item price is captured when a draft is created or updated and is subsequently used during confirmation.
- **Risk/decision:** This means a product price change after draft creation does not automatically change the existing draft price.
- **Required decision:** Confirm whether this snapshot behavior is the intended sales policy or whether confirmation must revalidate current product pricing.
- **Status:** **Open — business policy confirmation required.** This is not automatically a defect.

### G. Test Infrastructure Complexity

- **Observation:** The E2E runner includes Windows Job Object containment, a PowerShell host, and a native helper in addition to the cross-platform runner.
- **Risk:** Test infrastructure has non-trivial implementation and maintenance cost relative to the current single E2E scenario.
- **Current decision:** Preserve the validated runner for the current closeout. Do not expand its process-management scope without a demonstrated requirement.
- **Potential improvement:** Evaluate a simpler process-management approach after the E2E workflow and CI requirements stabilize. Any simplification must preserve database isolation and safe cleanup.
- **Status:** **Open — maintainability review deferred; not a blocker for the current E2E workflow.**

## Phase 7.6 Closeout Findings (9 December 2026)

- **Local format-check limitation:** The exact `npm run format:check` includes
  the intentionally untracked local `gemini.md` and fails on that file. The
  file was not read, changed, staged, or deleted. This is an environment
  limitation, not a verified tracked-source formatting regression.
- **Docker validation:** Resolved for this closeout run. With Docker Desktop
  available, `docker compose config --quiet` and `docker compose build api`
  passed; existing PostgreSQL/API containers were healthy and both health
  endpoints returned HTTP 200. No volume reset or destructive migration was
  performed.
- **Development dependency audit:** Full root and frontend audits report one
  critical and nine moderate findings in development tooling, including
  `cross-spawn` and `minimatch` paths through ESLint/typescript-eslint. The
  production-only root audit reports zero vulnerabilities. Dependency changes
  require a separate maintenance decision and were not applied in Phase 7.6.
- **CI evidence:** Run #48 succeeded for HEAD, including both quality jobs;
  see https://github.com/zeineddinbachtiar/Stockflow/actions/runs/48112213085.

**Closeout classification:** No verified production dependency vulnerability
or application regression is a release blocker. The development-tooling audit,
single-role E2E scope, and existing business/security
findings are non-blocking known or deferred items requiring separate scope.

## Register Maintenance Rules

- Preserve original issue identifiers SF-01 through SF-14.
- Do not mark an item **Committed** without a verified Git commit.
- Distinguish **Implemented** from **Locally Validated** and **Committed**.
- Keep historical findings separate from current implementation evidence.
- Do not invent business rules for inactive resources, customer ownership, registration, or session policies.
- Do not remove historical test data or reset database volumes as a cleanup shortcut.
- When a finding is resolved, retain its history and add the resolving commit or validation reference.
- New security/architecture findings must receive an explicit scope and priority before being added to the numbered roadmap.
