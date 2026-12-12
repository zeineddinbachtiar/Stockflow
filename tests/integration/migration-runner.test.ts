import { randomUUID } from "node:crypto";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { Pool } from "pg";

import {
  discoverMigrations,
  runMigrations,
} from "../../scripts/migration-runner.mjs";

const migrationsDirectory = path.resolve("database", "migrations");
const createdSchemas: string[] = [];
const requiredConnectionSettings = [
  "DB_HOST",
  "DB_PORT",
  "DB_NAME",
  "DB_MIGRATION_USER",
  "DB_MIGRATION_PASSWORD",
] as const;

for (const setting of requiredConnectionSettings) {
  assert.ok(
    process.env[setting]?.trim(),
    `Missing required migration test connection setting: ${setting}`,
  );
}

assert.equal(
  process.env.DB_NAME,
  "stockflow_test_db",
  "Migration runner integration tests must use the dedicated test database.",
);

const migrationPool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_MIGRATION_USER,
  password: process.env.DB_MIGRATION_PASSWORD,
  max: 4,
  connectionTimeoutMillis: 5_000,
  application_name: "stockflow-migration-runner-integration",
});

async function openIsolatedSchema() {
  const schemaName = `sf_migration_${randomUUID().replaceAll("-", "")}`;
  await migrationPool.query(`CREATE SCHEMA ${schemaName}`);
  createdSchemas.push(schemaName);

  const client = await migrationPool.connect();
  try {
    await client.query(`SET search_path TO ${schemaName}`);
  } catch (error) {
    client.release(true);
    throw error;
  }

  return { client, schemaName };
}

after(async () => {
  try {
    for (const schemaName of createdSchemas) {
      await migrationPool.query(`DROP SCHEMA ${schemaName} CASCADE`);
    }
  } finally {
    await migrationPool.end();
  }
});

test("migrates a fresh schema in version order and is idempotent", async () => {
  const { client } = await openIsolatedSchema();

  try {
    const firstRun = await runMigrations(client, migrationsDirectory);
    const secondRun = await runMigrations(client, migrationsDirectory);

    assert.deepEqual(firstRun, ["001", "002", "003", "004", "005"]);
    assert.deepEqual(secondRun, []);

    const history = await client.query(
      "SELECT version FROM schema_migrations ORDER BY version",
    );
    assert.deepEqual(
      history.rows.map((row) => row.version),
      ["001", "002", "003", "004", "005"],
    );

    const authSessionsTable = await client.query(
      "SELECT to_regclass('auth_sessions') IS NOT NULL AS exists",
    );
    assert.equal(authSessionsTable.rows[0]?.exists, true);

    const refreshHistoryTable = await client.query(
      "SELECT to_regclass('auth_session_refresh_token_history') IS NOT NULL AS exists",
    );
    assert.equal(refreshHistoryTable.rows[0]?.exists, true);

    const absoluteExpirationColumn = await client.query(
      `SELECT is_nullable
       FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND table_name = 'auth_sessions'
         AND column_name = 'absolute_expires_at'`,
    );
    assert.equal(absoluteExpirationColumn.rows[0]?.is_nullable, "NO");

    const cleanupIndexes = await client.query<{
      indexname: string;
      indexdef: string;
    }>(
      `SELECT indexname, indexdef
       FROM pg_indexes
       WHERE schemaname = current_schema()
         AND indexname IN (
           'idx_auth_sessions_effective_expires_at',
           'idx_auth_sessions_revoked_at'
         )
       ORDER BY indexname`,
    );
    assert.deepEqual(
      cleanupIndexes.rows.map((row) => row.indexname),
      [
        "idx_auth_sessions_effective_expires_at",
        "idx_auth_sessions_revoked_at",
      ],
    );
    assert.match(
      cleanupIndexes.rows[0]?.indexdef.toLowerCase() ?? "",
      /least\(expires_at, absolute_expires_at\)/,
    );
    assert.match(
      cleanupIndexes.rows[1]?.indexdef.toLowerCase() ?? "",
      /where \(revoked_at is not null\)/,
    );
  } finally {
    client.release(true);
  }
});

test("upgrades version 001 through 005 and preserves existing data", async () => {
  const { client } = await openIsolatedSchema();

  try {
    const migrations = await discoverMigrations(migrationsDirectory);
    const initialMigration = migrations[0];
    assert.equal(initialMigration?.version, "001");

    await client.query("BEGIN");
    await client.query(initialMigration.sql);
    await client.query("COMMIT");

    await client.query(
      `INSERT INTO categories (name, description)
       VALUES ('Migration preservation fixture', 'Existing row')`,
    );

    const appliedVersions = await runMigrations(client, migrationsDirectory);
    assert.deepEqual(appliedVersions, ["002", "003", "004", "005"]);

    const category = await client.query(
      `SELECT description
       FROM categories
       WHERE name = 'Migration preservation fixture'`,
    );
    assert.equal(category.rows[0]?.description, "Existing row");

    const history = await client.query(
      "SELECT version FROM schema_migrations ORDER BY version",
    );
    assert.deepEqual(
      history.rows.map((row) => row.version),
      ["001", "002", "003", "004", "005"],
    );
  } finally {
    client.release(true);
  }
});

test("backfills and caps existing session expiration data", async () => {
  const { client } = await openIsolatedSchema();

  try {
    const migrations = await discoverMigrations(migrationsDirectory);

    for (const migration of migrations.slice(0, 3)) {
      await client.query("BEGIN");
      await client.query(migration.sql);
      await client.query("COMMIT");
    }

    const userResult = await client.query<{ id: string }>(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ('Migration Fixture', 'migration-fixture@stockflow.local', 'hash', 'ADMIN')
       RETURNING id`,
    );
    const userId = userResult.rows[0]?.id;
    assert.ok(userId);

    const cappedSession = {
      id: randomUUID(),
      refreshTokenHash: "a".repeat(64),
      createdAt: "2024-01-01T00:00:00.000Z",
      lastRefreshedAt: "2024-01-05T00:00:00.000Z",
      expiresAt: "2024-05-01T00:00:00.000Z",
      revokedAt: "2024-01-10T00:00:00.000Z",
      expectsCap: true,
    };
    const earlierExpirySession = {
      id: randomUUID(),
      refreshTokenHash: "c".repeat(64),
      createdAt: "2024-02-01T00:00:00.000Z",
      lastRefreshedAt: "2024-02-04T00:00:00.000Z",
      expiresAt: "2024-02-20T00:00:00.000Z",
      revokedAt: null,
      expectsCap: false,
    };
    const sessionFixtures = [cappedSession, earlierExpirySession];

    for (const fixture of sessionFixtures) {
      await client.query(
        `INSERT INTO auth_sessions (
           id,
           user_id,
           refresh_token_hash,
           created_at,
           last_refreshed_at,
           expires_at,
           revoked_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          fixture.id,
          userId,
          fixture.refreshTokenHash,
          fixture.createdAt,
          fixture.lastRefreshedAt,
          fixture.expiresAt,
          fixture.revokedAt,
        ],
      );
    }

    await client.query(
      `INSERT INTO auth_session_refresh_token_history (
         session_id, refresh_token_hash, consumed_at
       )
       VALUES ($1, $2, $3)`,
      [cappedSession.id, "b".repeat(64), cappedSession.createdAt],
    );

    assert.deepEqual(await runMigrations(client, migrationsDirectory), [
      "004",
      "005",
    ]);

    const sessions = await client.query<{
      id: string;
      user_id: string;
      refresh_token_hash: string;
      created_at: Date;
      last_refreshed_at: Date;
      expires_at: Date;
      revoked_at: Date | null;
      absolute_expires_at: Date;
      expected_absolute_expires_at: Date;
    }>(
      `SELECT
         id,
         user_id,
         refresh_token_hash,
         created_at,
         last_refreshed_at,
         expires_at,
         revoked_at,
         absolute_expires_at,
         created_at + INTERVAL '90 days' AS expected_absolute_expires_at
       FROM auth_sessions
       WHERE id = ANY($1::uuid[])`,
      [sessionFixtures.map((fixture) => fixture.id)],
    );
    const sessionsById = new Map(
      sessions.rows.map((session) => [session.id, session]),
    );

    for (const fixture of sessionFixtures) {
      const session = sessionsById.get(fixture.id);
      assert.ok(session, `Migrated session ${fixture.id} was not found.`);
      assert.equal(session.user_id, userId);
      assert.equal(session.refresh_token_hash.trim(), fixture.refreshTokenHash);
      assert.equal(session.created_at.getTime(), Date.parse(fixture.createdAt));
      assert.equal(
        session.last_refreshed_at.getTime(),
        Date.parse(fixture.lastRefreshedAt),
      );
      assert.equal(
        session.revoked_at?.getTime() ?? null,
        fixture.revokedAt ? Date.parse(fixture.revokedAt) : null,
      );
      assert.equal(
        session.absolute_expires_at.getTime(),
        session.expected_absolute_expires_at.getTime(),
      );

      if (fixture.expectsCap) {
        assert.equal(
          session.expires_at.getTime(),
          session.absolute_expires_at.getTime(),
        );
      } else {
        assert.equal(
          session.expires_at.getTime(),
          Date.parse(fixture.expiresAt),
        );
      }
    }

    const history = await client.query<{ refresh_token_hash: string }>(
      `SELECT refresh_token_hash
       FROM auth_session_refresh_token_history
       WHERE session_id = $1`,
      [cappedSession.id],
    );
    assert.deepEqual(
      history.rows.map((row) => row.refresh_token_hash.trim()),
      ["b".repeat(64)],
    );
  } finally {
    client.release(true);
  }
});

test("leaves a database already at version 005 unchanged", async () => {
  const { client } = await openIsolatedSchema();

  try {
    await runMigrations(client, migrationsDirectory);
    await client.query(
      `INSERT INTO categories (name, description)
       VALUES ('Already migrated fixture', 'Must remain')`,
    );

    const before = await client.query(
      "SELECT version, description, applied_at FROM schema_migrations ORDER BY version",
    );
    const appliedVersions = await runMigrations(client, migrationsDirectory);
    const afterRun = await client.query(
      "SELECT version, description, applied_at FROM schema_migrations ORDER BY version",
    );
    const category = await client.query(
      `SELECT description
       FROM categories
       WHERE name = 'Already migrated fixture'`,
    );

    assert.deepEqual(appliedVersions, []);
    assert.deepEqual(afterRun.rows, before.rows);
    assert.equal(category.rows[0]?.description, "Must remain");
  } finally {
    client.release(true);
  }
});

test("rolls back schema and migration history when a migration fails", async () => {
  const { client } = await openIsolatedSchema();
  const temporaryDirectory = await mkdtemp(
    path.join(os.tmpdir(), "stockflow-migration-failure-"),
  );

  try {
    await client.query(
      `CREATE TABLE schema_migrations (
         version VARCHAR(100) PRIMARY KEY,
         description TEXT NOT NULL,
         applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
       )`,
    );
    await writeFile(
      path.join(temporaryDirectory, "001_force_failure.sql"),
      `CREATE TABLE migration_failure_marker (id INTEGER);
       INSERT INTO schema_migrations (version, description)
       VALUES ('001', 'Intentional test failure');
       SELECT 1 / 0;`,
    );

    await assert.rejects(
      runMigrations(client, temporaryDirectory),
      /division by zero/,
    );

    const marker = await client.query(
      "SELECT to_regclass('migration_failure_marker') IS NOT NULL AS exists",
    );
    const history = await client.query("SELECT version FROM schema_migrations");
    assert.equal(marker.rows[0]?.exists, false);
    assert.deepEqual(history.rows, []);
  } finally {
    client.release(true);
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
});

test("serializes concurrent migration runners with an advisory lock", async () => {
  const { client: firstClient, schemaName } = await openIsolatedSchema();
  const secondClient = await migrationPool.connect();

  try {
    await secondClient.query(`SET search_path TO ${schemaName}`);
    const expectedVersions = (
      await discoverMigrations(migrationsDirectory)
    ).map((migration) => migration.version);

    const [firstResult, secondResult] = await Promise.all([
      runMigrations(firstClient, migrationsDirectory),
      runMigrations(secondClient, migrationsDirectory),
    ]);

    assert.deepEqual(
      [...firstResult, ...secondResult].sort(),
      expectedVersions,
    );
    assert.ok(
      firstResult.length === 0 || secondResult.length === 0,
      `Expected one runner to wait and see the completed migration history. First=${firstResult} Second=${secondResult}`,
    );

    const history = await firstClient.query(
      "SELECT version FROM schema_migrations ORDER BY version",
    );
    assert.deepEqual(
      history.rows.map((row) => row.version),
      ["001", "002", "003", "004", "005"],
    );
  } finally {
    firstClient.release(true);
    secondClient.release(true);
  }
});

test("rejects malformed or non-contiguous migration filenames", async () => {
  const temporaryDirectory = await mkdtemp(
    path.join(os.tmpdir(), "stockflow-migration-discovery-"),
  );

  try {
    await writeFile(
      path.join(temporaryDirectory, "not-a-version.sql"),
      "SELECT 1;",
    );
    await assert.rejects(
      discoverMigrations(temporaryDirectory),
      /Invalid migration filename/,
    );

    await rm(temporaryDirectory, { recursive: true, force: true });
    await mkdir(temporaryDirectory);
    await writeFile(
      path.join(temporaryDirectory, "001_create_one.sql"),
      "SELECT 1;",
    );
    await writeFile(
      path.join(temporaryDirectory, "003_create_three.sql"),
      "SELECT 1;",
    );
    await assert.rejects(
      discoverMigrations(temporaryDirectory),
      /must be contiguous/,
    );
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
});
