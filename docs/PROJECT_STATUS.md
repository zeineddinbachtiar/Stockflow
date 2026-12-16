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
`146092f11541430ac896db0ebc87a9fd10b6ff2b` (`146092f`),
`docs: update project status and documentation`. GitHub Actions Run #56 for
that commit succeeded on 16 December 2026; both CI jobs passed:
https://github.com/zeineddinbachtiar/Stockflow/actions/runs/49761968143.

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

## Completed Work

| Work item                                      | Status    | Full commit SHA                            | Git subject                                                        |
| ---------------------------------------------- | --------- | ------------------------------------------ | ------------------------------------------------------------------ |
| SF-01 — Reversible Product Lifecycle           | Committed | `827827bd374bd40f112718007446b8c159c1d9e2` | `feat(products): implement reversible product lifecycle`           |
| SF-02 — Category Detail & Product Filtering    | Committed | `2c6f8f1a0f6c20f5fa1d2d9820dd5b5a56f46368` | `feat(categories): add category detail and product filtering`      |
| SF-03 — Database Migration Runner              | Committed | `263cdec87210b2b8f84db77bd26dd5e5e04d6f6e` | `feat(db): add versioned migration runner`                         |
| SF-04 — Authentication Session Recovery        | Committed | `934ac09c9857be11bc21c604f76389b79fdd3527` | `fix(auth): restore sessions after access token expiry`            |
| SF-05 — API Refresh/Retry Error Propagation    | Committed | `fb732544a98adb8bf3f8b1f697e954e5dc63fcf7` | `test(auth): cover refresh and retry error propagation`            |
| SF-06 — OpenAPI Parity                         | Committed | `960372bff0ca76a3cc09df7fd949e045f35e9f11` | `docs(api): align OpenAPI authentication contracts`                |
| SF-07 — Project Progress Ledger                | Committed | `54ca8d041de007f85274ed27c30b5328a17d28ed` | `docs(project): add recovery roadmap and progress ledger`          |
| SF-08 / Phase 7.4.3 — Dropdown Option Fetching | Committed | `297551bbbe33a9a32782c101549f9e2790350d24` | `feat(ui): support paginated dropdown options`                     |
| Phase 7.4.1 — Inventory UI Workflow Testing    | Committed | `7a7b513735dcd3dc0b74b3ff9f4781d0988906db` | `test(inventory): strengthen inventory UI workflow coverage`       |
| Phase 7.4.2 — Orders UI Workflow Testing       | Committed | `93f7566045fb493133031133f26e8e3a2246466e` | `fix(orders): harden order workflow and inventory updates`         |
| Inventory Explorer                             | Committed | `22d5213ae0c5ef5f8f4b2d296ffc5a80afb46345` | `feat(inventory): add inventory explorer and warehouse navigation` |
| SF-09 — Master-Data Lifecycle                  | Committed | `56ada96e8fb7c76fd04efbbd1ac0fb2305e1ecb4` | `feat: enforce master-data lifecycle and stock clearance rules`    |
| SF-10 — Operational Workflow Tests             | Committed | `aa2cdd6dfee295ad25abaa1e1391d9d97643c8e2` | `test(e2e): add isolated order lifecycle smoke test`               |
| SF-11 — Modal Lifecycle and Accessibility      | Committed | `c55120e3da5a7cb6ca21a0de7d5e264b11536b39` | `fix(ui): complete modal accessibility lifecycle`                  |
| SF-12 — Stale-Data Error Visibility            | Committed | `b048817286c3a4fc8a1618d31b4bc6db413d7504` | `fix(ui): preserve cached data on refetch errors`                  |
| SF-13 — Category Deactivation Policy           | Committed | `146092f11541430ac896db0ebc87a9fd10b6ff2b` | `docs: update project status and documentation`                    |
| Authentication session hardening               | Committed | `bc7fe48aa186988e946fc1620e671e42ec75c612` | Auth session lifecycle, cleanup, and hardening                     |
| Dependency and formatting maintenance          | Committed | `2394f6c5b71397000b4f6be11260e610cb697242` | Dependency audit and formatting maintenance                        |

## Active Phase and Next Action

- **Phase 7.3:** remains in progress until broader phase acceptance has been
  formally established.
- **Phase 7.4:** committed. Inventory, order, dropdown, and focused full-stack
  ADMIN E2E workflow implementation is recorded; CI Run #56 passed the focused
  ADMIN browser workflow.
- **Phase 7.5:** remains in progress. SF-09, SF-11, SF-12, and SF-13 are
  committed; SF-14 remains open while the identified cross-document
  inconsistencies are corrected, validated, and committed.
- **Phase 7.6:** remains in progress. The documentation baseline commit and
  subsequent CI Run #56 are verified, but final closeout acceptance is not
  complete while this follow-up consistency correction remains open.

See [ROADMAP.md](./ROADMAP.md) for phase dependencies and acceptance
criteria, and [KNOWN_ISSUES.md](./KNOWN_ISSUES.md) for the SF-01–SF-14
issue register.

## Outstanding Risks and Work

- **SF-09 (P2):** Committed in `56ada96e8fb7c76fd04efbbd1ac0fb2305e1ecb4`, with
  lifecycle, inactive-resource, clearance, and restoration tests. Category
  policy is approved and committed separately as SF-13.
- **SF-10 (P2):** Inventory and order UI workflow tests are implemented.
  The E2E workflow currently covers one ADMIN order lifecycle, not a complete
  role-based E2E matrix.
- **SF-11 (P2):** Committed in `c55120e3da5a7cb6ca21a0de7d5e264b11536b39`.
- **SF-12 (P2):** Committed in `b048817286c3a4fc8a1618d31b4bc6db413d7504`.
- **SF-13 (P2):** **Committed**. The approved category deactivation policy is
  recorded in [DECISIONS.md](./DECISIONS.md) in commit
  `146092f11541430ac896db0ebc87a9fd10b6ff2b`; its implementation and
  integration tests were committed in
  `56ada96e8fb7c76fd04efbbd1ac0fb2305e1ecb4`.
- **SF-14 (P3):** Original frontend/source cleanup findings have been addressed
  or reconciled. The documentation closeout commit exists, but this review
  found outdated cross-document references. SF-14 remains **In Progress** until
  these corrections are validated and committed.
- **Security follow-up:** Public registration creates `SALES_STAFF`;
  invitation-only registration is not implemented.
- No complete administrator-facing user-management API is established.
- Customer ownership boundaries between sales users are not implemented.
- Tokens remain in JavaScript-accessible `sessionStorage`, retaining XSS exposure.
- Registration can reveal duplicate-email existence through a distinct conflict
  response.
- Rate limiting uses an in-memory store; multi-instance deployment requires
  shared storage.
- Authentication-session cleanup has no built-in scheduler.
- Explicit PostgreSQL `statement_timeout` and `lock_timeout` remain an
  operational review item.
- Order price snapshot behavior remains a business-policy question.
- The E2E browser suite covers one ADMIN order lifecycle, not a full
  role-based matrix.
- SIGINT/SIGTERM runtime interruption remains unverified.
- Test infrastructure complexity remains a deferred maintainability
  consideration.

## Latest Validation Evidence

### Current CI evidence — Run #56

- CI URL:
  https://github.com/zeineddinbachtiar/Stockflow/actions/runs/49761968143
- Commit: `146092f11541430ac896db0ebc87a9fd10b6ff2b`
  (`docs: update project status and documentation`).
- Both CI jobs succeeded. This run validates the committed documentation
  baseline, not the current follow-up consistency corrections.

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

The latest verified CI result is Run #56 for commit
`146092f11541430ac896db0ebc87a9fd10b6ff2b`
(https://github.com/zeineddinbachtiar/Stockflow/actions/runs/49761968143).
It passed both CI jobs. Historical local Docker validation and Run #48 remain
recorded in [VALIDATION_LOG.md](./VALIDATION_LOG.md). Historical Phase 7.2 test
and coverage figures remain baselines, not results of a current full regression
run.
