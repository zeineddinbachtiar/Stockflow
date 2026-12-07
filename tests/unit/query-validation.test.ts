import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";

import { AppError } from "../../src/errors/app-error";
import { parseQueryOrThrow } from "../../src/utils/query-validation";

test("parseQueryOrThrow returns transformed and default query values", () => {
  const schema = z.object({
    limit: z.coerce.number().int().default(50),
    search: z.string().trim().optional(),
  });

  const result = parseQueryOrThrow(schema, {
    limit: "25",
    search: "  StockFlow  ",
  });

  assert.deepEqual(result, {
    limit: 25,
    search: "StockFlow",
  });
});

test("parseQueryOrThrow throws the standard validation AppError", () => {
  const schema = z.object({
    limit: z.coerce.number().int().min(1),
  });

  assert.throws(
    () => parseQueryOrThrow(schema, { limit: "invalid" }),
    (error: unknown) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.statusCode, 400);
      assert.equal(error.code, "VALIDATION_ERROR");
      assert.equal(error.message, "Request validation failed.");

      const details = error.details as Array<{
        field: string;
        message: string;
      }>;

      assert.equal(details.length, 1);
      assert.equal(details[0]?.field, "limit");
      assert.ok(details[0]?.message);

      return true;
    },
  );
});
