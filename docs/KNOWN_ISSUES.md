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
- **Current implementation:** Product lifecycle is **resolved through SF-01** (committed as `827827bd374bd40f112718007446b8c159c1d9e2`). Warehouse reactivation remains available through an ADMIN endpoint and API wrapper, but the warehouse page still lists active warehouses and offers no inactive listing/reactivation flow. Categories still have deactivation but no reactivation endpoint or inactive-management flow. Category deactivation does not resolve the related-product policy; see SF-13.
- **Additional operational concern:** Warehouse deactivation does not currently establish a clearance or stock-zero requirement. Ordinary stock operations require an active warehouse, while cancellation of an already confirmed order can restore stock. The behavior of stock restoration into an inactive warehouse needs an explicit operational rule and verification.
- **Evidence:** [warehouse routes](../src/routes/warehouse.routes.ts), [warehouse service](../src/services/warehouse.service.ts), [warehouse API](../frontend/src/features/warehouses/warehouse.api.ts), [WarehousesPage](../frontend/src/pages/WarehousesPage.tsx), [category routes](../src/routes/category.routes.ts), [category service](../src/services/category.service.ts), [CategoriesPage](../frontend/src/pages/CategoriesPage.tsx), and [order service](../src/services/order.service.ts).
- **Impact:** Operators cannot manage inactive warehouses consistently from the UI. Deactivation may leave existing stock unavailable to ordinary stock operations. Category lifecycle can leave active products usable under an inactive category without a documented cross-entity rule.
- **Acceptance:** Define archive/reactivation behavior per resource; provide the required inactive discovery and authorized reactivation flows; define and test related inventory/order/product behavior without assuming cascade semantics. Warehouse deactivation must not silently create inaccessible stock.
- **Status:** **In Progress** — product lifecycle is resolved by SF-01; warehouse and category lifecycle remain outstanding.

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
- **Remaining limitations:** Only one ADMIN E2E workflow is covered. Sales/warehouse role workflows, insufficient-stock E2E behavior, login refresh/recovery through the browser, and SIGINT/SIGTERM runtime interruption are not established by this E2E scenario. E2E execution in CI has not been verified.
- **Impact:** Operational UI or integration regressions can escape coverage outside the tested flows. CI does not currently provide the same browser/database E2E evidence as the local Windows run.
- **Acceptance:** Keep the focused inventory and order UI workflows; retain the full-stack ADMIN smoke workflow; verify environment and database isolation; keep cleanup bounded and safe; and document the limits of the single E2E scenario. Additional role-specific E2E cases should be added only when they cover integration risks not already protected by backend integration and frontend tests.
- **Status:** **Locally Validated** — 7.4.1 and 7.4.2 are committed; the 7.4.4 E2E workflow and runner hardening passed targeted local validation on Windows but remain uncommitted. The full role-based E2E matrix and CI execution remain open.

## SF-11 — Modal Lifecycle and Accessibility Gaps

- **Priority:** P2.
- **Problem:** Modal lifecycle and keyboard accessibility are inconsistent across shared and detail dialogs.
- **Initial audit finding:** The key handler was attached to the dialog rather than a document-level focus boundary; programmatic focus escape was not fully restored; Escape could close during submission despite disabled close controls; some detail dialogs duplicated `role="dialog"` markup.
- **Current implementation:** A shared `ModalDialog`, `ConfirmDialog`, and `useModalDialog` provide dialog semantics, body-scroll locking, initial and restored focus, Escape handling, and Tab wrapping. The related foundation was committed in `9f2225b14a5ba00749a9ddd580b5267d4369ed2c` (`feat(ui): implement accessible modal confirmations`). Gaps remain: keyboard handling is attached to the dialog, focus moved programmatically outside is not reclaimed, Escape always invokes `onClose` even when `closeDisabled` or a mutation is active, and several detail dialogs still implement their own dialog markup.
- **Evidence:** [useModalDialog](../frontend/src/components/ui/useModalDialog.ts), [ModalDialog](../frontend/src/components/ui/ModalDialog.tsx), [ConfirmDialog](../frontend/src/components/ui/ConfirmDialog.tsx), [ModalDialog tests](../frontend/src/components/ui/ModalDialog.test.tsx), [OrdersPage](../frontend/src/pages/OrdersPage.tsx), and [CustomersPage](../frontend/src/pages/CustomersPage.tsx).
- **Impact:** Keyboard users can lose modal focus or dismiss an in-flight operation unexpectedly; duplicated dialog implementations can diverge.
- **Acceptance:** Use a consistent modal primitive with a reliable focus boundary and restoration, configurable Escape behavior that respects pending mutations, accessible background behavior, and keyboard tests for focus escape, Tab, Escape, and pending-submit cases.
- **Status:** **In Progress** — shared modal work is present, but the focus-boundary and Escape gaps remain unresolved.

## SF-12 — Stale-Data Errors Can Be Hidden

- **Priority:** P2.
- **Problem:** A failed refetch can leave previous page/filter data visible without clearly warning the user that it is stale.
- **Initial audit finding:** Queries using `placeholderData: (previousData) => previousData` could retain prior results while list errors were rendered only when the result list was empty.
- **Current implementation:** This pattern remains in list pages, including inventory, orders, products, categories, customers, warehouses, and stock movements. Their list error state commonly depends on the displayed array being empty, so a failed background/page/filter refetch with previous data can be hidden.
- **Evidence:** [InventoryPage](../frontend/src/pages/InventoryPage.tsx), [OrdersPage](../frontend/src/pages/OrdersPage.tsx), [ProductsPage](../frontend/src/pages/ProductsPage.tsx), [CategoriesPage](../frontend/src/pages/CategoriesPage.tsx), [CustomersPage](../frontend/src/pages/CustomersPage.tsx), [WarehousesPage](../frontend/src/pages/WarehousesPage.tsx), and [StockMovementsPage](../frontend/src/pages/StockMovementsPage.tsx).
- **Impact:** Users may mistake old-page or old-filter results for the requested current data and may not know a refresh failed.
- **Acceptance:** Distinguish initial-load and background/refetch errors, show an explicit stale-data warning when prior data is retained, and avoid presenting prior-page/filter results as current without clear indication.
- **Status:** **Planned** — no SF-12 implementation is recorded.

## SF-13 — Category Deactivation Policy with Active Products Is Undefined

- **Priority:** P2.
- **Problem:** The business rule for deactivating a category that contains active products is undefined.
- **Initial audit finding:** Active products in inactive categories remained usable in orders; order confirmation validated product status but not category status.
- **Current implementation:** Category deactivation does not inspect or change related products. Product creation/category reassignment requires an active category, but order confirmation checks product activity only. No approved cascade or prohibition policy is recorded; this is a decision still needed, not permission to add cascade behavior.
- **Evidence:** [category service](../src/services/category.service.ts), [category repository](../src/repositories/category.repositories.ts), [product service](../src/services/product.service.ts), and [order service](../src/services/order.service.ts).
- **Impact:** The category's inactive status does not prevent an already associated active product from being selected or confirmed in an order. Changing this behavior without a decision could unexpectedly block transactions or alter related products.
- **Acceptance:** Decide and document whether category deactivation is blocked while active products exist, archives related products, or only removes the category from new selections; then implement and test the chosen rule without assuming cascade behavior.
- **Status:** **Planned** — awaiting an explicit business decision; no new decision is recorded in [DECISIONS.md](./DECISIONS.md).

## SF-14 — Documentation and Frontend Cleanup

- **Priority:** P3.
- **Problem:** Project and frontend documentation/metadata and small cleanup items remain inconsistent or incomplete.
- **Initial audit finding:** The audit identified incomplete root/frontend README coverage, stale authentication documentation, generic `frontend/index.html` language/title, apparently unused assets, duplicate comments, and potentially duplicated test-database migration verification.
- **Current implementation:** The root README contains setup and migration guidance added with SF-03, and SF-07 adds project tracking docs, but the frontend README remains the Vite template and the root authentication section describes login/access tokens without the full refresh/logout contract. `frontend/index.html` still has `lang="en"` and the title `frontend`. `frontend/src/assets/hero.png`, `react.svg`, and `vite.svg` have no references under `frontend/src` or `frontend/index.html` in the audited search; confirm references across the full project before removal. The current test DB setup calls the shared migration runner and separately verifies required tables; the audit's duplication concern is historical and should be re-evaluated before any cleanup. No asset, comment, or runtime cleanup was made for this issue.
- **Additional documentation concern:** The README contains a broad statement about CI/testing completion, but the CI workflow does not currently run the Playwright E2E workflow. README claims must distinguish existing automated checks from the locally validated E2E scenario.
- **Evidence:** [root README](../README.md), [frontend README](../frontend/README.md), [frontend HTML entry](../frontend/index.html), [frontend assets](../frontend/src/assets), [test DB setup](../scripts/setup-test-db.mjs), and [CI workflow](../.github/workflows/ci.yml).
- **Impact:** Contributors may follow generic or incomplete setup/auth guidance; browser metadata may not identify the application; project status may overstate CI coverage; unverified cleanup could remove referenced assets or useful checks.
- **Acceptance:** Complete the root and frontend README content (including actual auth/session behavior), set accurate frontend language/title, align CI claims with actual workflow coverage, verify asset/comment references before removing anything, and retain only necessary test-database verification. Validate cleanup without changing runtime behavior.
- **Status:** **In Progress** — project and setup documentation exists, but README alignment, frontend metadata, and remaining audit items are outstanding.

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

## Register Maintenance Rules

- Preserve original issue identifiers SF-01 through SF-14.
- Do not mark an item **Committed** without a verified Git commit.
- Distinguish **Implemented** from **Locally Validated** and **Committed**.
- Keep historical findings separate from current implementation evidence.
- Do not invent business rules for inactive resources, customer ownership, registration, or session policies.
- Do not remove historical test data or reset database volumes as a cleanup shortcut.
- When a finding is resolved, retain its history and add the resolving commit or validation reference.
- New security/architecture findings must receive an explicit scope and priority before being added to the numbered roadmap.
