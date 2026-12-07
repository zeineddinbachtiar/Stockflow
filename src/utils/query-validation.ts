import type { z } from "zod";

import { AppError } from "../errors/app-error";

/**
 * Parse and validate an HTTP query using a Zod schema.
 *
 * Keeps query validation errors consistent across controllers.
 */
export function parseQueryOrThrow<TSchema extends z.ZodType>(
  schema: TSchema,
  input: unknown,
): z.output<TSchema> {
  const parsed = schema.safeParse(input);

  if (!parsed.success) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Request validation failed.",
      parsed.error.issues.map((issue) => ({
        field: issue.path.map(String).join("."),
        message: issue.message,
      })),
    );
  }

  return parsed.data;
}
