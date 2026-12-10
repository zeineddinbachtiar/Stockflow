export type SeedSafetyInput = {
  NODE_ENV: string;
  DB_NAME: string;
  ALLOW_DEMO_SEED: boolean;
};

export function assertSeedAllowed({
  NODE_ENV,
  DB_NAME,
  ALLOW_DEMO_SEED,
}: SeedSafetyInput): void {
  if (NODE_ENV === "production") {
    throw new Error(
      "Database seeding is disabled in production. Use NODE_ENV=test with DB_NAME=stockflow_test_db for automated fixtures, or explicitly opt in to development demo seeding.",
    );
  }

  if (NODE_ENV === "development") {
    if (!ALLOW_DEMO_SEED) {
      throw new Error(
        "Development demo seeding is disabled. Set ALLOW_DEMO_SEED=true for a one-time explicit demo seed.",
      );
    }
    return;
  }

  if (NODE_ENV === "test") {
    if (DB_NAME !== "stockflow_test_db") {
      throw new Error(
        `Test seeding is only allowed for DB_NAME=stockflow_test_db; received DB_NAME=${DB_NAME}.`,
      );
    }
    return;
  }

  throw new Error(
    `Database seeding is disabled for unsupported NODE_ENV=${NODE_ENV}. Use development, test, or production explicitly.`,
  );
}
