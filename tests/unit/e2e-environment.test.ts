import { test } from "node:test";
import assert from "node:assert/strict";

import {
  API_FORBIDDEN_ENVIRONMENT_VARIABLES,
  SEED_FORBIDDEN_ENVIRONMENT_VARIABLES,
  createApiEnvironment,
  createPlaywrightEnvironment,
  createSeedEnvironment,
} from "../../scripts/e2e-environment.mjs";

test("API environment excludes privileged and seed credentials", () => {
  const sourceEnvironment = {
    DB_HOST: "db-host",
    DB_PORT: "5432",
    DB_NAME: "stockflow_test_db",
    DB_USER: "runtime-user",
    DB_PASSWORD: "runtime-password",
    JWT_SECRET: "runtime-jwt-secret",
    POSTGRES_ADMIN_USER: "admin-user",
    POSTGRES_ADMIN_PASSWORD: "admin-password",
    SEED_ADMIN_PASSWORD: "seed-admin-password",
    SEED_WAREHOUSE_PASSWORD: "seed-warehouse-password",
    SEED_SALES_PASSWORD: "seed-sales-password",
    DB_MIGRATION_USER: "migration-user",
    DB_MIGRATION_PASSWORD: "migration-password",
  };
  const sourceSnapshot = { ...sourceEnvironment };

  const apiEnvironment = createApiEnvironment(sourceEnvironment, {
    NODE_ENV: "test",
    PORT: "3301",
  });

  assert.deepEqual(sourceEnvironment, sourceSnapshot);

  for (const variable of API_FORBIDDEN_ENVIRONMENT_VARIABLES) {
    assert.equal(apiEnvironment[variable], undefined, variable);
  }

  assert.deepEqual(
    {
      DB_HOST: apiEnvironment.DB_HOST,
      DB_PORT: apiEnvironment.DB_PORT,
      DB_NAME: apiEnvironment.DB_NAME,
      DB_USER: apiEnvironment.DB_USER,
      DB_PASSWORD: apiEnvironment.DB_PASSWORD,
      JWT_SECRET: apiEnvironment.JWT_SECRET,
    },
    {
      DB_HOST: "db-host",
      DB_PORT: "5432",
      DB_NAME: "stockflow_test_db",
      DB_USER: "runtime-user",
      DB_PASSWORD: "runtime-password",
      JWT_SECRET: "runtime-jwt-secret",
    },
  );
});

test("seed environment retains required credentials without privileged credentials", () => {
  const sourceEnvironment = {
    DB_HOST: "db-host",
    DB_PORT: "5432",
    DB_NAME: "stockflow_db",
    DB_USER: "runtime-user",
    DB_PASSWORD: "runtime-password",
    JWT_SECRET: "runtime-jwt-secret",
    ALLOW_DEMO_SEED: "true",
    POSTGRES_ADMIN_USER: "admin-user",
    POSTGRES_ADMIN_PASSWORD: "admin-password",
    SEED_ADMIN_PASSWORD: "seed-admin-password",
    SEED_WAREHOUSE_PASSWORD: "seed-warehouse-password",
    SEED_SALES_PASSWORD: "seed-sales-password",
    DB_MIGRATION_USER: "migration-user",
    DB_MIGRATION_PASSWORD: "migration-password",
    OTHER_SEED_SETTING: "preserved-setting",
  };
  const sourceSnapshot = { ...sourceEnvironment };

  const seedEnvironment = createSeedEnvironment(sourceEnvironment, {
    NODE_ENV: "test",
    DB_NAME: "stockflow_test_db",
  });

  assert.deepEqual(sourceEnvironment, sourceSnapshot);
  assert.equal(seedEnvironment.SEED_ADMIN_PASSWORD, "seed-admin-password");
  assert.equal(
    seedEnvironment.SEED_WAREHOUSE_PASSWORD,
    "seed-warehouse-password",
  );
  assert.equal(seedEnvironment.SEED_SALES_PASSWORD, "seed-sales-password");
  assert.equal(seedEnvironment.DB_HOST, "db-host");
  assert.equal(seedEnvironment.DB_PORT, "5432");
  assert.equal(seedEnvironment.DB_NAME, "stockflow_test_db");
  assert.equal(seedEnvironment.DB_USER, "runtime-user");
  assert.equal(seedEnvironment.DB_PASSWORD, "runtime-password");
  assert.equal(seedEnvironment.JWT_SECRET, "runtime-jwt-secret");
  assert.equal(seedEnvironment.ALLOW_DEMO_SEED, "true");
  assert.equal(seedEnvironment.OTHER_SEED_SETTING, "preserved-setting");

  for (const variable of SEED_FORBIDDEN_ENVIRONMENT_VARIABLES) {
    assert.equal(seedEnvironment[variable], undefined, variable);
  }
});

test("Playwright environment keeps only E2E configuration and required credentials", () => {
  const sourceEnvironment = {
    PATH: "system-path",
    SystemRoot: "system-root",
    NODE_ENV: "development",
    DB_HOST: "db-host",
    DB_PORT: "5432",
    DB_NAME: "stockflow_db",
    DB_USER: "runtime-user",
    DB_PASSWORD: "runtime-password",
    E2E_SCHEMA_NAME: "stockflow_e2e_0123456789abcdef0123456789abcdef",
    STOCKFLOW_E2E_RUNNER: "0",
    SEED_ADMIN_PASSWORD: "seed-admin-password",
    SEED_WAREHOUSE_PASSWORD: "seed-warehouse-password",
    SEED_SALES_PASSWORD: "seed-sales-password",
    POSTGRES_ADMIN_USER: "admin-user",
    POSTGRES_ADMIN_PASSWORD: "admin-password",
    DB_MIGRATION_USER: "migration-user",
    DB_MIGRATION_PASSWORD: "migration-password",
    JWT_SECRET: "runtime-jwt-secret",
    UNRELATED_SETTING: "unrelated-value",
  };
  const sourceSnapshot = { ...sourceEnvironment };

  const playwrightEnvironment: Record<string, string | undefined> =
    createPlaywrightEnvironment(sourceEnvironment, {
      NODE_ENV: "test",
      DB_NAME: "stockflow_test_db",
      STOCKFLOW_E2E_RUNNER: "1",
    });

  assert.deepEqual(sourceEnvironment, sourceSnapshot);
  for (const variable of [
    "POSTGRES_ADMIN_USER",
    "POSTGRES_ADMIN_PASSWORD",
    "DB_MIGRATION_USER",
    "DB_MIGRATION_PASSWORD",
    "SEED_WAREHOUSE_PASSWORD",
    "SEED_SALES_PASSWORD",
    "JWT_SECRET",
    "UNRELATED_SETTING",
  ]) {
    assert.equal(playwrightEnvironment[variable], undefined, variable);
  }

  assert.deepEqual(playwrightEnvironment, {
    PATH: "system-path",
    SystemRoot: "system-root",
    NODE_ENV: "test",
    DB_HOST: "db-host",
    DB_PORT: "5432",
    DB_NAME: "stockflow_test_db",
    DB_USER: "runtime-user",
    DB_PASSWORD: "runtime-password",
    E2E_SCHEMA_NAME: "stockflow_e2e_0123456789abcdef0123456789abcdef",
    STOCKFLOW_E2E_RUNNER: "1",
    SEED_ADMIN_PASSWORD: "seed-admin-password",
  });
});
