import type { QueryResult, QueryResultRow } from "pg";

import { pool } from "../config/database";

export const AUTH_SESSION_CLEANUP_MIN_BATCH_SIZE = 1;
export const AUTH_SESSION_CLEANUP_MAX_BATCH_SIZE = 250;

const EXPIRED_SESSION_ELIGIBILITY = `
  session.revoked_at IS NULL
  AND LEAST(session.expires_at, session.absolute_expires_at)
    <= $1::timestamptz - INTERVAL '30 days'
`;

const REVOKED_SESSION_ELIGIBILITY = `
  session.revoked_at IS NOT NULL
  AND session.revoked_at <= $1::timestamptz - INTERVAL '90 days'
`;

export interface AuthSessionCleanupBatchResult {
  sessionsDeleted: number;
  refreshHistoryRowsDeleted: number;
}

export interface AuthSessionCleanupConnection {
  query<T extends QueryResultRow = QueryResultRow>(
    queryText: string,
    values?: unknown[],
  ): Promise<QueryResult<T>>;
  release(): void;
}

function assertValidBatchSize(batchSize: number): void {
  if (
    !Number.isInteger(batchSize) ||
    batchSize < AUTH_SESSION_CLEANUP_MIN_BATCH_SIZE ||
    batchSize > AUTH_SESSION_CLEANUP_MAX_BATCH_SIZE
  ) {
    throw new RangeError(
      `Batch size must be an integer between ${AUTH_SESSION_CLEANUP_MIN_BATCH_SIZE} and ${AUTH_SESSION_CLEANUP_MAX_BATCH_SIZE}.`,
    );
  }
}

async function countEligibleSessions(
  eligibility: "expired" | "revoked",
): Promise<number> {
  const predicate =
    eligibility === "expired"
      ? `
          session.revoked_at IS NULL
          AND LEAST(session.expires_at, session.absolute_expires_at)
            <= cleanup_clock.checked_at - INTERVAL '30 days'
        `
      : `
          session.revoked_at IS NOT NULL
          AND session.revoked_at
            <= cleanup_clock.checked_at - INTERVAL '90 days'
        `;

  const result = await pool.query<{ total: string }>(
    `WITH cleanup_clock AS MATERIALIZED (
       SELECT clock_timestamp() AS checked_at
     )
     SELECT COUNT(*)::text AS total
     FROM auth_sessions AS session
     CROSS JOIN cleanup_clock
     WHERE ${predicate}`,
  );

  return Number(result.rows[0]?.total ?? 0);
}

export function countEligibleExpiredAuthSessions(): Promise<number> {
  return countEligibleSessions("expired");
}

export function countEligibleRevokedAuthSessions(): Promise<number> {
  return countEligibleSessions("revoked");
}

function getSessionIds(result: QueryResult<{ id: string }>): string[] {
  return result.rows.map((row) => row.id);
}

function getCount(result: QueryResult<{ total: string }>): number {
  return Number(result.rows[0]?.total ?? 0);
}

/**
 * Delete eligible parent sessions in one bounded transaction.
 *
 * Refresh-token history is removed by the auth_sessions foreign-key cascade.
 */
export async function deleteEligibleAuthSessionsBatch(
  batchSize: number,
  connect: () => Promise<AuthSessionCleanupConnection> = () => pool.connect(),
): Promise<AuthSessionCleanupBatchResult> {
  assertValidBatchSize(batchSize);

  const client = await connect();
  let transactionOpen = false;

  try {
    await client.query("BEGIN");
    transactionOpen = true;

    const clockResult = await client.query<{ checked_at: Date }>(
      "SELECT clock_timestamp() AS checked_at",
    );
    const batchTime = clockResult.rows[0]?.checked_at;

    if (!(batchTime instanceof Date) || Number.isNaN(batchTime.getTime())) {
      throw new Error("Could not read the authentication cleanup clock.");
    }

    const candidatesResult = await client.query<{ id: string }>(
      `SELECT session.id
       FROM auth_sessions AS session
       WHERE (
         (${EXPIRED_SESSION_ELIGIBILITY})
         OR (${REVOKED_SESSION_ELIGIBILITY})
       )
       ORDER BY session.id ASC
       LIMIT $2
       FOR UPDATE OF session SKIP LOCKED`,
      [batchTime, batchSize],
    );
    const candidateIds = getSessionIds(candidatesResult);

    if (candidateIds.length === 0) {
      await client.query("COMMIT");
      transactionOpen = false;

      return { sessionsDeleted: 0, refreshHistoryRowsDeleted: 0 };
    }

    // Recheck the approved retention predicates while holding each row lock.
    const eligibleResult = await client.query<{ id: string }>(
      `SELECT session.id
       FROM auth_sessions AS session
       WHERE session.id = ANY($2::uuid[])
         AND (
           (${EXPIRED_SESSION_ELIGIBILITY})
           OR (${REVOKED_SESSION_ELIGIBILITY})
         )
       ORDER BY session.id ASC`,
      [batchTime, candidateIds],
    );
    const eligibleIds = getSessionIds(eligibleResult);

    if (eligibleIds.length === 0) {
      await client.query("COMMIT");
      transactionOpen = false;

      return { sessionsDeleted: 0, refreshHistoryRowsDeleted: 0 };
    }

    const historyCountResult = await client.query<{ total: string }>(
      `SELECT COUNT(*)::text AS total
       FROM auth_session_refresh_token_history
       WHERE session_id = ANY($1::uuid[])`,
      [eligibleIds],
    );
    const refreshHistoryRowsDeleted = getCount(historyCountResult);

    const deleteResult = await client.query<{ id: string }>(
      `DELETE FROM auth_sessions AS session
       WHERE session.id = ANY($2::uuid[])
         AND (
           (${EXPIRED_SESSION_ELIGIBILITY})
           OR (${REVOKED_SESSION_ELIGIBILITY})
         )
       RETURNING session.id`,
      [batchTime, eligibleIds],
    );
    const deletedSessionIds = getSessionIds(deleteResult);

    if (deletedSessionIds.length !== eligibleIds.length) {
      throw new Error(
        "The authentication cleanup batch deleted an unexpected number of sessions.",
      );
    }

    await client.query("COMMIT");
    transactionOpen = false;

    return {
      sessionsDeleted: deletedSessionIds.length,
      refreshHistoryRowsDeleted,
    };
  } catch (error: unknown) {
    if (transactionOpen) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError: unknown) {
        throw new AggregateError(
          [error, rollbackError],
          "Authentication session cleanup failed and rollback also failed.",
          { cause: rollbackError },
        );
      }
    }

    throw error;
  } finally {
    client.release();
  }
}
