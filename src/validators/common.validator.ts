import { z } from "zod";

// Maximum signed BIGINT value supported by PostgreSQL.
const MAX_POSTGRES_BIGINT = 9223372036854775807n;

interface PositiveBigIntIdSchemaMessages {
  format?: string;
  range?: string;
}

/**
 * Creates a validator for positive PostgreSQL BIGINT IDs.
 * Messages can be customized to preserve existing API validation responses.
 */
export function createPositiveBigIntIdSchema(
  messages: PositiveBigIntIdSchemaMessages = {},
) {
  return z
    .string()
    .trim()
    .regex(
      /^[1-9]\d*$/,
      messages.format ?? "ID must be a positive integer.",
    )
    .refine((value) => {
      try {
        return BigInt(value) <= MAX_POSTGRES_BIGINT;
      } catch {
        return false;
      }
    }, messages.range ?? "ID exceeds the maximum supported BIGINT value.");
}

/**
 * Default validator used for PostgreSQL BIGINT route parameters.
 */
export const positiveBigIntIdSchema = createPositiveBigIntIdSchema();

/**
 * Validate pagination query parameters.
 *
 * Defaults:
 * - limit: 50
 * - offset: 0
 *
 * Maximum:
 * - limit: 100
 * - offset: 1,000,000
 */
export const paginationQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).max(1000000).default(0),
  })
  .strict();
