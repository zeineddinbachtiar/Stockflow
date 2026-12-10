import { test } from "node:test";
import assert from "node:assert/strict";
import { assertSeedAllowed } from "../../src/utils/seed-safety.js";

const assertRejected = (input: Parameters<typeof assertSeedAllowed>[0]) =>
  assert.throws(() => assertSeedAllowed(input), Error);

test("rejects production seeding when demo seed is disabled", () => {
  assertRejected({
    NODE_ENV: "production",
    DB_NAME: "stockflow",
    ALLOW_DEMO_SEED: false,
  });
});

test("rejects production seeding even when demo seed is enabled", () => {
  assertRejected({
    NODE_ENV: "production",
    DB_NAME: "stockflow",
    ALLOW_DEMO_SEED: true,
  });
});

test("rejects development seeding when demo seed is disabled", () => {
  assertRejected({
    NODE_ENV: "development",
    DB_NAME: "stockflow",
    ALLOW_DEMO_SEED: false,
  });
});

test("allows development seeding only with explicit demo seed opt-in", () => {
  assert.doesNotThrow(() =>
    assertSeedAllowed({
      NODE_ENV: "development",
      DB_NAME: "stockflow",
      ALLOW_DEMO_SEED: true,
    }),
  );
});

test("allows test seeding only for the dedicated test database", () => {
  assert.doesNotThrow(() =>
    assertSeedAllowed({
      NODE_ENV: "test",
      DB_NAME: "stockflow_test_db",
      ALLOW_DEMO_SEED: false,
    }),
  );
});

test("rejects test seeding for any other database", () => {
  assertRejected({
    NODE_ENV: "test",
    DB_NAME: "stockflow",
    ALLOW_DEMO_SEED: false,
  });
});

test("rejects unsupported environments", () => {
  assertRejected({
    NODE_ENV: "staging",
    DB_NAME: "stockflow",
    ALLOW_DEMO_SEED: true,
  });
});
