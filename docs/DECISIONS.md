# Decisions

## SF-01 — Reversible Product Lifecycle

Product deactivation is a reversible lifecycle state, not deletion. A product
may be deactivated with zero or positive stock, and every existing inventory
balance remains visible by warehouse.

- Active products remain the default result for `GET /products`. Only ADMIN
  may request `status=inactive` or reactivate a product.
- Inactive products cannot be used for receipts, positive adjustments, reorder
  level changes, new orders, draft item updates, or order confirmation.
- ADMIN and WAREHOUSE_STAFF may clear an inactive product's existing balance
  using ISSUE or a negative ADJUSTMENT. Neither operation may reduce stock
  below zero.
- Clearance must target an inventory balance that already exists. It must not
  create a zero-balance inventory row for an inactive product.
- Reactivation restores normal active-product behavior. A confirmed order may
  still be cancelled after deactivation; cancellation restores its stock and
  records the existing order-cancellation movement.
- Product status changes and stock operations serialize on a product row lock.
  Balance updates and stock movement records remain atomic.

Operationally, deactivation does not dispose of or transfer stock. Staff must
clear each warehouse balance through the allowed clearance operations before
the product is considered physically depleted. Existing inactive stock remains
available for audit and inventory review until cleared or the product is
reactivated.

## SF-13 — Category Deactivation Policy

A category may be deactivated even when it contains active products.
Deactivating a category must not automatically deactivate its products or
remove their category associations.

The approved rules are:

1. Deactivating a category does not cascade to its products.
2. Existing products remain active and retain their category association.
3. Existing active products remain eligible for normal order and transaction
   operations, even while their category is inactive.
4. New products cannot be created with an inactive category.
5. An existing product cannot be reassigned to an inactive category.
6. An existing product may be edited while retaining its current category
   association, even if that category is inactive.
7. An existing product may be moved to an active category.
8. An inactive product cannot be reactivated while its category remains
   inactive.
9. The category must be reactivated before the inactive product can be
   reactivated.
10. Reactivating a category does not automatically reactivate its inactive
    products.

Operationally, category deactivation removes the category from new product
assignment without disrupting existing products or historical and ongoing
operational workflows. Product and category lifecycles remain independent.

The current implementation and tests supporting this decision include
`src/services/category.service.ts`, `src/services/product.service.ts`,
`src/services/order.service.ts`, `tests/integration/master-data.test.ts`, and
`tests/integration/product-lifecycle.test.ts`. The implementation was committed
as part of `56ada96e8fb7c76fd04efbbd1ac0fb2305e1ecb4`.

## Phase 7.6 — Portfolio/Demo Product and Architecture Risk Decisions

**Approval:** Project owner, 16 December 2026.

These decisions define the accepted portfolio/demo scope. They do not certify
StockFlow as production-ready for multi-user organizational deployment.

### Product and account scope

1. Customer records are shared master data across sales users in the current
   product scope. Per-sales-user customer ownership is not required.
2. Public registration remains enabled for the demo and creates
   `SALES_STAFF` accounts. Invitation-only onboarding and administrator-facing
   user management are outside the current portfolio scope.
3. Duplicate-email registration continues to return its current distinct
   conflict response. The associated account-enumeration risk is accepted for
   this scope.
4. An order draft retains the unit price captured at its latest creation or
   item update. Confirmation uses that saved price snapshot; it does not
   revalidate the current product price.

### Security and operational risk disposition

1. Existing refresh-session controls remain the accepted implementation:
   hashed refresh tokens, atomic one-time rotation, replay handling, a
   30-day idle lifetime, and a 90-day absolute lifetime. JavaScript-readable
   `sessionStorage` remains an accepted portfolio/demo limitation; no
   authentication-storage architecture change is approved by this decision.
2. The in-memory rate limiter is accepted only for a single application
   instance. A multi-instance deployment requires a shared rate-limit store
   and is outside this scope.
3. Bounded manual authentication-session cleanup is accepted at the current
   deployment scale. Automated scheduling is deferred.
4. PostgreSQL `statement_timeout` and `lock_timeout` are deferred until
   workload and deployment requirements justify concrete values.
5. The single ADMIN browser E2E order-lifecycle workflow is the intentional
   full-stack smoke scope. Additional role-based browser scenarios are not
   required unless a specific uncovered integration risk is identified.
6. SIGINT/SIGTERM E2E interruption testing is deferred. Preserve the current
   isolated runner; simplification is also deferred until a demonstrated
   maintenance need exists.

These decisions are limited to the portfolio/demo scope. Any move toward
multi-user organizational production deployment requires a new security,
operational, and product acceptance review.
