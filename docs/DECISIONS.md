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
