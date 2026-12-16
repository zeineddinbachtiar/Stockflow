# StockFlow Phase 7 Roadmap

Statuses use only **Planned**, **In Progress**, **Implemented**,
**Locally Validated**, and **Committed**. A locally validated change is not
considered committed until it is recorded in Git. A committed issue does not
automatically imply that its containing phase is complete.

## Phase Summary

| Phase                                                     | Scope                                                                                                                                                                                                                      | Dependency                                                         | Acceptance criteria                                                                                                                                                      | Actual status                                                                                                                                                                                                      |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 7.0 — Repository & Worktree Reconciliation                | Establish branch, HEAD, remote, and worktree baseline; preserve unrelated local work.                                                                                                                                      | Initial prerequisite                                               | Branch and remote baseline are known; no unrelated work is overwritten; worktree state is recorded.                                                                      | Locally Validated — at closeout start, `main` and `origin/main` matched at `1207ce1`; the tracked worktree was clean and unrelated untracked files were preserved.                                                 |
| 7.1 — Dependencies & Database Baseline                    | Review dependency manifests/lockfiles and establish a safe, repeatable database baseline.                                                                                                                                  | 7.0                                                                | Dependency state and database baseline are verified without data reset or unintended schema/data changes.                                                                | **Committed** — root/frontend dependency trees and full audits passed; lock metadata matched; migration tests cover fresh-schema, upgrade, idempotency, rollback, locking and preservation; Compose config passed. |
| 7.2 — Full Local Quality Gate                             | Establish the local test, typecheck, lint, formatting, and coverage baseline.                                                                                                                                              | 7.1                                                                | Required local quality commands pass and measured coverage is recorded.                                                                                                  | Locally Validated — historical baseline recorded in [VALIDATION_LOG.md](./VALIDATION_LOG.md). This baseline has not been rerun as a full regression after subsequent changes.                                      |
| 7.3 — P1 Runtime & Business Risks                         | Resolve high-impact runtime, data, and business-rule risks.                                                                                                                                                                | 7.1 and 7.2                                                        | Each approved P1 scope has verified acceptance evidence; unresolved work remains visible.                                                                                | **Committed** — SF-01 through SF-06 meet their acceptance criteria; separate accepted/deferred risks remain visible. Missing exact subphase mapping for SF-01, SF-02, and SF-06 is not a closure blocker.          |
| 7.4 — Integration & Frontend Workflow Coverage            | Verify inventory issue/adjustment/reorder-level UI flows, full order draft-to-cancellation UI lifecycle, SF-08 paginated dropdown options, and a full-stack E2E smoke workflow.                                            | 7.2; SF-07 project ledger                                          | Inventory and orders workflows are verified, then a role-appropriate UI/API/database smoke workflow passes.                                                              | **Committed** — 7.4.1–7.4.4 have committed implementation evidence. CI Run #58 passed the focused ADMIN E2E workflow; the suite is not a complete Sales/Warehouse browser matrix.                                  |
| 7.5 — Accessibility, Error States & Master Data Lifecycle | Close modal focus/Escape gaps, define consistent inactive-resource lifecycle, surface stale-data errors, document and verify the approved category deactivation policy, and complete final documentation/frontend cleanup. | 7.2; relevant master-data/API behavior and approved business rules | Accessible focus and Escape behavior, explicit stale-data errors, approved category/resource lifecycle rules, and verified cleanup meet their issue acceptance criteria. | **Committed** — SF-09 through SF-14 are committed; final documentation/frontend cleanup and closeout are recorded in `092d43d36d24d9c4affbbc19363b266b04bfa525`.                                                   |
| 7.6 — Final Hardening & CI Closeout                       | Final risk review, regression gate, dependency audit, and CI/deployment closeout.                                                                                                                                          | 7.2–7.5                                                            | Final local/CI gates and deployment documentation are verified; no unresolved release blocker remains.                                                                   | **Committed** — Run #58 and final owner-approved portfolio/demo risk dispositions are recorded. The scope is not production-readiness certification.                                                               |

## Confirmed Subphase Status

### Historical acceptance status at repository baseline `1207ce11bae9f9828fba1339d33312a4d3993f86`

The following Phase 7.5/7.6 and SF-14 statuses describe the prior checkpoint
before the final documentation closeout commit. They were subsequently
completed and committed in `092d43d36d24d9c4affbbc19363b266b04bfa525`.

- **Phase 7.1:** **Committed** — dependency/database verification passed
  without resetting databases or Docker volumes.
- **Phase 7.3:** **Committed** — SF-01 through SF-06 acceptance passed.
  Exact numbered mapping for SF-01, SF-02, and SF-06 was not established and
  does not prevent closure.
- **Phase 7.4:** **Committed**. 7.4.1–7.4.4 have committed implementation
  evidence. CI Run #57 passed the focused ADMIN E2E workflow at that
  checkpoint; it does not represent a complete role-based browser matrix.
- **Phase 7.5:** **Locally Validated** at this checkpoint — SF-09 and
  SF-11–SF-13 were committed; final SF-14 documentation changes were locally
  validated but not yet committed.
- **Phase 7.6:** **Locally Validated** at this checkpoint — CI Run #57 had
  passed and the project owner had approved the portfolio/demo risk
  dispositions; the final documentation update was not yet committed.

- **SF-09:** **Committed** — `56ada96e8fb7c76fd04efbbd1ac0fb2305e1ecb4`.
- **SF-13:** **Committed** — approved decision recorded in
  `146092f11541430ac896db0ebc87a9fd10b6ff2b`; implementation and integration
  tests committed in `56ada96e8fb7c76fd04efbbd1ac0fb2305e1ecb4`.
- **SF-11:** **Committed** — `c55120e3da5a7cb6ca21a0de7d5e264b11536b39`.
- **SF-12:** **Committed** — `b048817286c3a4fc8a1618d31b4bc6db413d7504`.
- **SF-10:** **Committed** — inventory/order UI workflow tests and the
  full-stack ADMIN E2E workflow have committed implementation evidence; CI
  Run #57 passed the focused ADMIN workflow at that checkpoint. The project
  owner approved this smoke scope; broader role-based E2E is not required for
  the portfolio/demo closeout.
- **SF-14:** **Locally Validated** at this checkpoint — cross-document
  references and cleanup findings were reconciled, but the final
  documentation update was not yet committed.

| Subphase/work item                                                | Scope and acceptance                                                                                                                                                             | Dependency                                             | Actual status                                                                                                                                                                                    |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SF-01 — Reversible Product Lifecycle                              | Deactivation/reactivation, inactive-product restrictions, inventory visibility, stock clearance, order rules, and serialized stock operations match the approved business rules. | Product/inventory/order baseline.                      | **Committed** — `827827bd374bd40f112718007446b8c159c1d9e2`. Exact numbered Phase 7 subphase allocation was not established in the original audit evidence.                                       |
| SF-02 — Category Detail & Product Filtering                       | Category detail shows members; `categoryId` filtering, pagination, count, not-found behavior, and API documentation agree.                                                       | Existing categories/products API.                      | **Committed** — `2c6f8f1a0f6c20f5fa1d2d9820dd5b5a56f46368`. Exact numbered Phase 7 subphase allocation was not established in the original audit evidence.                                       |
| SF-03 — Database Migration Runner                                 | Versioned, transactional, idempotent migrations with advisory locking; safe fresh/existing database behavior.                                                                    | Existing migrations and database baseline.             | **Committed** — `263cdec87210b2b8f84db77bd26dd5e5e04d6f6e`; explicitly identified as Phase 7.3.4.                                                                                                |
| SF-04 — Authentication Session Recovery                           | Startup preserves a refreshable session, restores authenticated state after refresh, and preserves session on transient failures.                                                | Existing auth/session contract.                        | **Committed** — `934ac09c9857be11bc21c604f76389b79fdd3527`; explicitly identified as Phase 7.3.2.                                                                                                |
| SF-05 — API Refresh/Retry Error Propagation                       | Refresh/retry failures preserve actual network/server errors, deduplicate concurrent refresh, and avoid retry loops.                                                             | SF-04.                                                 | **Committed** — `fb732544a98adb8bf3f8b1f697e954e5dc63fcf7`; explicitly identified as Phase 7.3.3.                                                                                                |
| SF-06 — OpenAPI Parity                                            | Document authentication request/response/security/error contracts from actual routes and controller behavior; add contract tests.                                                | Implemented API behavior.                              | **Committed** — `960372bff0ca76a3cc09df7fd949e045f35e9f11`; exact numbered Phase 7 subphase allocation was not verified.                                                                         |
| SF-07 — Project Progress Ledger                                   | Maintain evidence-based status, roadmap, known-issue, and validation documents without changing runtime behavior.                                                                | Repository/history/recovery audit.                     | **Committed** — `54ca8d041de007f85274ed27c30b5328a17d28ed`. Subsequent ledger synchronization is documentation maintenance, not a reopening of SF-07.                                            |
| 7.4.1 — Inventory UI Workflow Testing (SF-10)                     | Verify inventory issue, adjustment, and reorder-level UI workflows, including success and error states.                                                                          | 7.2 and SF-07 review.                                  | **Committed** — `7a7b513735dcd3dc0b74b3ff9f4781d0988906db`.                                                                                                                                      |
| 7.4.2 — Orders UI Workflow Testing (SF-10)                        | Verify order draft creation, editing, confirmation, and cancellation through the UI, including expected stock effects.                                                           | 7.2 and 7.4.1 sequencing.                              | **Committed** — `93f7566045fb493133031133f26e8e3a2246466e`.                                                                                                                                      |
| SF-08 / 7.4.3 — Dropdown Option Fetching                          | Reach API-backed options past the first 100 while preserving search, pagination, selected values, and retry behavior.                                                            | Existing paginated APIs.                               | **Committed** — `297551bbbe33a9a32782c101549f9e2790350d24`.                                                                                                                                      |
| 7.4.4 — Full-stack E2E Smoke Workflow (SF-10)                     | Exercise a role-appropriate login, draft, confirmation, stock movement, and cancellation/restoration flow across UI, API, and database.                                          | 7.4.1 and 7.4.2.                                       | **Committed** — `aa2cdd6dfee295ad25abaa1e1391d9d97643c8e2`. CI Run #57 passed one ADMIN workflow; this does not establish a complete role-based test matrix.                                     |
| SF-09 — Master-Data Lifecycle (7.5.2)                             | Provide consistent inactive discovery/reactivation per resource; resolve remaining warehouse/category lifecycle gaps. Product lifecycle is already resolved by SF-01.            | SF-01; resource-specific lifecycle rules.              | **Committed** — `56ada96e8fb7c76fd04efbbd1ac0fb2305e1ecb4`; category behavior follows the approved SF-13 policy.                                                                                 |
| SF-10 — Operational Frontend Workflow Tests (7.4.1, 7.4.2, 7.4.4) | Complete inventory and order UI mutation coverage and a full-stack E2E smoke flow.                                                                                               | 7.2; 7.4.1 precedes 7.4.2 and 7.4.4.                   | **Committed** — inventory and order UI workflows are committed, and 7.4.4 is committed in `aa2cdd6dfee295ad25abaa1e1391d9d97643c8e2`. One ADMIN workflow is covered, not a complete role matrix. |
| SF-11 — Modal Lifecycle and Accessibility (7.5.1)                 | Standardize modal focus boundary/restoration, Escape policy during mutations, accessible background behavior, and keyboard tests.                                                | Shared modal foundation and 7.2.                       | **Committed** — `c55120e3da5a7cb6ca21a0de7d5e264b11536b39`.                                                                                                                                      |
| SF-12 — Stale-Data Error Visibility (7.5.3)                       | Distinguish initial and refetch errors and clearly label retained stale list data.                                                                                               | 7.2; list-query review.                                | **Committed** — `b048817286c3a4fc8a1618d31b4bc6db413d7504`.                                                                                                                                      |
| SF-13 — Category Deactivation Policy (7.5.4)                      | Document the approved behavior for active products in a deactivated category and verify it against the implementation and tests.                                                 | SF-09 category lifecycle decision.                     | **Committed** — decision recorded in `146092f11541430ac896db0ebc87a9fd10b6ff2b`; implementation and tests committed in `56ada96e8fb7c76fd04efbbd1ac0fb2305e1ecb4`.                               |
| SF-14 — Documentation and Frontend Cleanup (7.5.5)                | Complete final cross-document synchronization and closeout after reconciling implementation cleanup findings.                                                                    | Final hardening; verify all references before removal. | **Committed** — `092d43d36d24d9c4affbbc19363b266b04bfa525`; final documentation closeout and frontend cleanup reconciliation.                                                                    |

## Phase Allocation Notes

## Inventory Explorer

The Inventory Explorer implementation is committed in
`22d5213ae0c5ef5f8f4b2d296ffc5a80afb46345`. It supports warehouse filtering,
category filtering, product filtering, text search by product name or SKU,
low-stock filtering, pagination, and warehouse-to-inventory navigation using
`warehouseId`. The backend inventory repository supports `warehouseId`,
`productId`, `categoryId`, `search`, and `lowStock`.

## Latest Validation Reference

The latest verified CI result is GitHub Actions Run #58 for commit
`092d43d36d24d9c4affbbc19363b266b04bfa525`, available at
https://github.com/zeineddinbachtiar/Stockflow/actions/runs/49797382572.
Both jobs and all reported steps succeeded on 16 December 2026. Runs #56, #57,
#55, and #48 remain historical evidence. The first-volume initialization
script was not executed directly in this final verification; Compose
configuration validation and image build are separate evidence.

## Phase 7.6 Closeout Note — Historical 9 December 2026 Checkpoint

At the 9 December 2026 checkpoint, Phase 7.6 remained **In Progress**.
Backend and frontend local gates, the focused full-stack E2E workflow, Compose
configuration, Docker image build, and container readiness validation passed.
The exact five-document Prettier check passed, and remote CI Run #48 was the
latest recorded CI at that historical checkpoint; it was later superseded by
Run #57 and then Run #58 on 16 December 2026. See
[VALIDATION_LOG.md](./VALIDATION_LOG.md) for command-level evidence.

- Explicitly verified numbered mappings are SF-04 = 7.3.2, SF-05 = 7.3.3,
  SF-03 = 7.3.4, and SF-08 = 7.4.3. The audit maps SF-09 and SF-11–SF-14
  into Phase 7.5, and SF-10 into 7.4.1, 7.4.2, and 7.4.4.
- The repository/audit evidence confirms SF-01, SF-02, and SF-06 are
  committed, but does not establish their exact numbered subphase allocation.
  Their acceptance criteria are satisfied, so this mapping gap does not prevent
  Phase 7.3 closure.
- SF-09 through SF-14 scope and priorities are recorded from the 17 November
  2026 Source Audit & Recovery Plan, Section 5; see [KNOWN_ISSUES.md](./KNOWN_ISSUES.md)
  for initial evidence and the separately verified current implementation
  status. Their mapping does not imply they are complete.
- Phase 7.4.1, 7.4.2, 7.4.3, and 7.4.4 are committed. The remaining
  limitation is that the E2E suite covers only one ADMIN workflow.
- At this 9 December checkpoint, Phase 7.5 remained incomplete: the SF-13
  policy decision and SF-14 documentation closeout had not yet been completed.
