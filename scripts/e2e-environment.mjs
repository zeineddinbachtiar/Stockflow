export const API_FORBIDDEN_ENVIRONMENT_VARIABLES = [
  "POSTGRES_ADMIN_USER",
  "POSTGRES_ADMIN_PASSWORD",
  "SEED_ADMIN_PASSWORD",
  "SEED_WAREHOUSE_PASSWORD",
  "SEED_SALES_PASSWORD",
  "DB_MIGRATION_USER",
  "DB_MIGRATION_PASSWORD",
];

export const SEED_FORBIDDEN_ENVIRONMENT_VARIABLES = [
  "POSTGRES_ADMIN_USER",
  "POSTGRES_ADMIN_PASSWORD",
  "DB_MIGRATION_USER",
  "DB_MIGRATION_PASSWORD",
];

export const PLAYWRIGHT_ENVIRONMENT_VARIABLES = [
  "PATH",
  "HOME",
  "TMPDIR",
  "TEMP",
  "TMP",
  "SystemRoot",
  "WINDIR",
  "SystemDrive",
  "COMSPEC",
  "PATHEXT",
  "USERPROFILE",
  "APPDATA",
  "LOCALAPPDATA",
  "NODE_ENV",
  "DB_HOST",
  "DB_PORT",
  "DB_NAME",
  "DB_USER",
  "DB_PASSWORD",
  "E2E_SCHEMA_NAME",
  "STOCKFLOW_E2E_RUNNER",
  "SEED_ADMIN_PASSWORD",
];

export function createApiEnvironment(sourceEnvironment, overrides) {
  const apiEnvironment = {
    ...sourceEnvironment,
    ...overrides,
  };

  for (const variable of API_FORBIDDEN_ENVIRONMENT_VARIABLES) {
    delete apiEnvironment[variable];
  }

  return apiEnvironment;
}

export function createSeedEnvironment(sourceEnvironment, overrides) {
  const seedEnvironment = {
    ...sourceEnvironment,
    ...overrides,
  };

  for (const variable of SEED_FORBIDDEN_ENVIRONMENT_VARIABLES) {
    delete seedEnvironment[variable];
  }

  return seedEnvironment;
}

export function createPlaywrightEnvironment(sourceEnvironment, overrides) {
  const environment = {
    ...sourceEnvironment,
    ...overrides,
  };

  return Object.fromEntries(
    PLAYWRIGHT_ENVIRONMENT_VARIABLES.filter(
      (variable) => typeof environment[variable] === "string",
    ).map((variable) => [variable, environment[variable]]),
  );
}
