import { test } from "node:test";
import assert from "node:assert/strict";

import {
  parseCleanupOptions,
  runCleanup,
} from "../../src/scripts/cleanup-auth-sessions";
import type { AuthSessionCleanupOperations } from "../../src/scripts/cleanup-auth-sessions";
import type { AuthSessionCleanupConnection } from "../../src/repositories/auth-session-cleanup.repositories";
import { deleteEligibleAuthSessionsBatch } from "../../src/repositories/auth-session-cleanup.repositories";
import type { QueryResult, QueryResultRow } from "pg";

test("cleanup CLI defaults to dry-run with bounded defaults", () => {
  assert.deepEqual(parseCleanupOptions([]), {
    execute: false,
    batchSize: 100,
    maxBatches: 10,
    help: false,
  });
});

test("cleanup CLI accepts explicit execution and batch limits", () => {
  assert.deepEqual(
    parseCleanupOptions(["--execute", "--batch-size", "25", "--max-batches=4"]),
    {
      execute: true,
      batchSize: 25,
      maxBatches: 4,
      help: false,
    },
  );
});

test("cleanup CLI rejects unsafe bounds and implicit option values", () => {
  assert.throws(() => parseCleanupOptions(["--batch-size", "0"]), RangeError);
  assert.throws(() => parseCleanupOptions(["--batch-size", "251"]), RangeError);
  assert.throws(
    () => parseCleanupOptions(["--max-batches", "1001"]),
    RangeError,
  );
  assert.throws(() => parseCleanupOptions(["--execute=false"]), Error);
  assert.throws(() => parseCleanupOptions(["--unknown"]), Error);
});

test("dry-run reports eligible counts without requesting deletion", async () => {
  let deleteCalls = 0;
  const operations: AuthSessionCleanupOperations = {
    countEligibleExpiredAuthSessions: async () => 3,
    countEligibleRevokedAuthSessions: async () => 2,
    deleteEligibleAuthSessionsBatch: async () => {
      deleteCalls += 1;
      return { sessionsDeleted: 1, refreshHistoryRowsDeleted: 1 };
    },
  };

  const report = await runCleanup(parseCleanupOptions([]), operations);

  assert.equal(report.eligibleExpiredSessions, 3);
  assert.equal(report.eligibleRevokedSessions, 2);
  assert.equal(report.sessionsDeleted, 0);
  assert.equal(report.refreshHistoryRowsDeleted, 0);
  assert.equal(report.batches, 0);
  assert.equal(report.eligibleSessionsRemaining, 5);
  assert.equal(report.batchLimitReached, false);
  assert.equal(deleteCalls, 0);
});

test("execute mode stops at its configured maximum batch count", async () => {
  let deleteCalls = 0;
  const operations: AuthSessionCleanupOperations = {
    countEligibleExpiredAuthSessions: async () => 100,
    countEligibleRevokedAuthSessions: async () => 0,
    deleteEligibleAuthSessionsBatch: async (batchSize) => {
      deleteCalls += 1;
      assert.equal(batchSize, 3);
      return { sessionsDeleted: batchSize, refreshHistoryRowsDeleted: 6 };
    },
  };

  const report = await runCleanup(
    parseCleanupOptions([
      "--execute",
      "--batch-size",
      "3",
      "--max-batches",
      "2",
    ]),
    operations,
  );

  assert.equal(deleteCalls, 2);
  assert.equal(report.batches, 2);
  assert.equal(report.sessionsDeleted, 6);
  assert.equal(report.refreshHistoryRowsDeleted, 12);
  assert.equal(report.batchLimitReached, true);
});

test("execution preserves successful batch progress when a later batch fails", async () => {
  let deleteCalls = 0;
  const progress: Array<{
    sessionsDeleted: number;
    refreshHistoryRowsDeleted: number;
    batches: number;
  }> = [];
  const operations: AuthSessionCleanupOperations = {
    countEligibleExpiredAuthSessions: async () => 10,
    countEligibleRevokedAuthSessions: async () => 0,
    deleteEligibleAuthSessionsBatch: async () => {
      deleteCalls += 1;

      if (deleteCalls === 2) {
        throw new Error("simulated later batch failure");
      }

      return { sessionsDeleted: 2, refreshHistoryRowsDeleted: 5 };
    },
  };

  await assert.rejects(
    () =>
      runCleanup(
        parseCleanupOptions(["--execute", "--batch-size", "2"]),
        operations,
        (report) => {
          progress.push({
            sessionsDeleted: report.sessionsDeleted,
            refreshHistoryRowsDeleted: report.refreshHistoryRowsDeleted,
            batches: report.batches,
          });
        },
      ),
    /simulated later batch failure/,
  );

  assert.deepEqual(progress, [
    { sessionsDeleted: 0, refreshHistoryRowsDeleted: 0, batches: 0 },
    { sessionsDeleted: 2, refreshHistoryRowsDeleted: 5, batches: 1 },
  ]);
});

test("failed cleanup batch rolls back and releases its connection", async () => {
  const failure = new Error("simulated database failure");
  const statements: string[] = [];
  let released = false;
  const client: AuthSessionCleanupConnection = {
    async query<T extends QueryResultRow = QueryResultRow>(
      queryText: string,
    ): Promise<QueryResult<T>> {
      statements.push(queryText);

      if (queryText === "SELECT clock_timestamp() AS checked_at") {
        throw failure;
      }

      return {
        command: queryText,
        fields: [],
        oid: 0,
        rowCount: 0,
        rows: [],
      };
    },
    release() {
      released = true;
    },
  };

  await assert.rejects(
    () => deleteEligibleAuthSessionsBatch(1, async () => client),
    (error: unknown) => error === failure,
  );

  assert.deepEqual(statements, [
    "BEGIN",
    "SELECT clock_timestamp() AS checked_at",
    "ROLLBACK",
  ]);
  assert.equal(released, true);
});

test("failed session deletion rolls back and releases its connection", async () => {
  const failure = new Error("simulated session deletion failure");
  const statements: string[] = [];
  let released = false;
  const normalizeQuery = (queryText: string) =>
    queryText
      .replace(/\s+/g, " ")
      .replace(/\s*([()])\s*/g, "$1")
      .trim();
  const createResult = <T extends QueryResultRow>(
    queryText: string,
    rows: unknown[] = [],
  ): QueryResult<T> => ({
    command: queryText,
    fields: [],
    oid: 0,
    rowCount: rows.length,
    rows: rows as T[],
  });
  const client: AuthSessionCleanupConnection = {
    async query<T extends QueryResultRow = QueryResultRow>(
      queryText: string,
    ): Promise<QueryResult<T>> {
      statements.push(normalizeQuery(queryText));

      if (queryText === "SELECT clock_timestamp() AS checked_at") {
        return createResult<T>(queryText, [
          { checked_at: new Date("2025-01-01T00:00:00.000Z") },
        ]);
      }

      if (queryText.includes("FOR UPDATE OF session SKIP LOCKED")) {
        return createResult<T>(queryText, [
          { id: "00000000-0000-4000-8000-000000000001" },
        ]);
      }

      if (queryText.includes("FROM auth_session_refresh_token_history")) {
        return createResult<T>(queryText, [{ total: "2" }]);
      }

      if (queryText.startsWith("DELETE FROM auth_sessions")) {
        throw failure;
      }

      if (queryText.startsWith("SELECT session.id")) {
        return createResult<T>(queryText, [
          { id: "00000000-0000-4000-8000-000000000001" },
        ]);
      }

      return createResult<T>(queryText);
    },
    release() {
      released = true;
    },
  };

  await assert.rejects(
    () => deleteEligibleAuthSessionsBatch(1, async () => client),
    (error: unknown) => error === failure,
  );

  const expectedStatements = [
    "BEGIN",
    "SELECT clock_timestamp() AS checked_at",
    `SELECT session.id
     FROM auth_sessions AS session
     WHERE (
       (session.revoked_at IS NULL
         AND LEAST(session.expires_at, session.absolute_expires_at)
           <= $1::timestamptz - INTERVAL '30 days')
       OR (session.revoked_at IS NOT NULL
         AND session.revoked_at <= $1::timestamptz - INTERVAL '90 days')
     )
     ORDER BY session.id ASC
     LIMIT $2
     FOR UPDATE OF session SKIP LOCKED`,
    `SELECT session.id
     FROM auth_sessions AS session
     WHERE session.id = ANY($2::uuid[])
       AND (
         (session.revoked_at IS NULL
           AND LEAST(session.expires_at, session.absolute_expires_at)
             <= $1::timestamptz - INTERVAL '30 days')
         OR (session.revoked_at IS NOT NULL
           AND session.revoked_at <= $1::timestamptz - INTERVAL '90 days')
       )
     ORDER BY session.id ASC`,
    `SELECT COUNT(*)::text AS total
     FROM auth_session_refresh_token_history
     WHERE session_id = ANY($1::uuid[])`,
    `DELETE FROM auth_sessions AS session
     WHERE session.id = ANY($2::uuid[])
       AND (
         (session.revoked_at IS NULL
           AND LEAST(session.expires_at, session.absolute_expires_at)
             <= $1::timestamptz - INTERVAL '30 days')
         OR (session.revoked_at IS NOT NULL
           AND session.revoked_at <= $1::timestamptz - INTERVAL '90 days')
       )
     RETURNING session.id`,
    "ROLLBACK",
  ].map(normalizeQuery);

  assert.deepEqual(statements, expectedStatements);
  assert.equal(statements.includes("COMMIT"), false);
  assert.equal(released, true);
});
