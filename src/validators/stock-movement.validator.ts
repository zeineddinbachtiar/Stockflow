import { z } from "zod";
import { createPositiveBigIntIdSchema } from "./common.validator";

const positiveIdSchema = createPositiveBigIntIdSchema({
  range: "ID exceeds the maximum supported value.",
});

const movementTypeSchema = z.enum([
  "RECEIPT",
  "ISSUE",
  "ADJUSTMENT",
  "ORDER_CONFIRM",
  "ORDER_CANCEL",
]);

/**
 * Stock movement list filters and pagination.
 */
export const stockMovementQuerySchema = z
  .object({
    warehouseId: positiveIdSchema.optional(),
    productId: positiveIdSchema.optional(),
    movementType: movementTypeSchema.optional(),

    limit: z.coerce.number().int().min(1).max(100).default(50),

    offset: z.coerce.number().int().min(0).max(1000000).default(0),
  })
  .strict();
