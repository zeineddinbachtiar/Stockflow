import { after, afterEach, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

import app from "../../src/app";
import { pool } from "../../src/config/database";
import {
  countEligibleExpiredAuthSessions,
  countEligibleRevokedAuthSessions,
  deleteEligibleAuthSessionsBatch,
} from "../../src/repositories/auth-session-cleanup.repositories";
import {
  createAuthSession,
  rotateAuthSession,
} from "../../src/repositories/auth-session.repositories";
import {
  generateRefreshToken,
  hashRefreshToken,
} from "../../src/utils/refresh-token";

const createdSessionIds: string[] = [];

async function getSeededAdminId(): Promise<string> {
  const result = await pool.query<{ id: string }>(
    `SELECT id
     FROM users
     WHERE email = $1
     LIMIT 1`,
    ["admin@stockflow.local"],
  );

  const userId = result.rows[0]?.id;

  if (!userId) {
    throw new Error("Seeded ADMIN user was not found.");
  }

  return userId;
}

async function createTestSession(): Promise<{
  sessionId: string;
  refreshToken: string;
  refreshTokenHash: string;
}> {
  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashRefreshToken(refreshToken);
  const sessionId = await createAuthSession(
    await getSeededAdminId(),
    refreshTokenHash,
  );

  createdSessionIds.push(sessionId);

  return { sessionId, refreshToken, refreshTokenHash };
}

async function setSessionAge(
  sessionId: string,
  options: {
    createdDaysAgo: number;
    expiresDaysFromNow: number;
    absoluteExpiresDaysFromNow: number;
    revokedDaysAgo?: number;
  },
): Promise<void> {
  await pool.query(
    `UPDATE auth_sessions
     SET
       created_at = NOW() - ($2::int * INTERVAL '1 day'),
       expires_at = NOW() + ($3::int * INTERVAL '1 day'),
       absolute_expires_at = NOW() + ($4::int * INTERVAL '1 day'),
       revoked_at = CASE
         WHEN $5::int IS NULL THEN NULL
         ELSE NOW() - ($5::int * INTERVAL '1 day')
       END
     WHERE id = $1`,
    [
      sessionId,
      options.createdDaysAgo,
      options.expiresDaysFromNow,
      options.absoluteExpiresDaysFromNow,
      options.revokedDaysAgo ?? null,
    ],
  );
}

async function sessionExists(sessionId: string): Promise<boolean> {
  const result = await pool.query("SELECT 1 FROM auth_sessions WHERE id = $1", [
    sessionId,
  ]);

  return result.rowCount === 1;
}

afterEach(async () => {
  if (createdSessionIds.length > 0) {
    await pool.query("DELETE FROM auth_sessions WHERE id = ANY($1::uuid[])", [
      createdSessionIds,
    ]);
    createdSessionIds.length = 0;
  }
});

after(async () => {
  await pool.end();
});

test("non-revoked sessions require 30 full days after effective expiry", async () => {
  const retained = await createTestSession();
  const eligible = await createTestSession();

  await setSessionAge(retained.sessionId, {
    createdDaysAgo: 60,
    expiresDaysFromNow: -29,
    absoluteExpiresDaysFromNow: 20,
  });
  await setSessionAge(eligible.sessionId, {
    createdDaysAgo: 90,
    expiresDaysFromNow: -31,
    absoluteExpiresDaysFromNow: 20,
  });

  const result = await deleteEligibleAuthSessionsBatch(250);

  assert.ok(result.sessionsDeleted >= 1);
  assert.equal(await sessionExists(retained.sessionId), true);
  assert.equal(await sessionExists(eligible.sessionId), false);
});

test("absolute expiration is used when it precedes idle expiration", async () => {
  const eligible = await createTestSession();
  await setSessionAge(eligible.sessionId, {
    createdDaysAgo: 90,
    expiresDaysFromNow: 20,
    absoluteExpiresDaysFromNow: -31,
  });

  const result = await deleteEligibleAuthSessionsBatch(250);

  assert.ok(result.sessionsDeleted >= 1);
  assert.equal(await sessionExists(eligible.sessionId), false);
});

test("revoked retention overrides expiration and uses the 90-day boundary", async () => {
  const expiredCountBefore = await countEligibleExpiredAuthSessions();
  const revokedCountBefore = await countEligibleRevokedAuthSessions();
  const recentlyRevoked = await createTestSession();
  const oldRevokedWithFutureExpiry = await createTestSession();
  const oldRevokedAndExpired = await createTestSession();

  await setSessionAge(recentlyRevoked.sessionId, {
    createdDaysAgo: 120,
    expiresDaysFromNow: -100,
    absoluteExpiresDaysFromNow: -80,
    revokedDaysAgo: 89,
  });
  await setSessionAge(oldRevokedWithFutureExpiry.sessionId, {
    createdDaysAgo: 120,
    expiresDaysFromNow: 20,
    absoluteExpiresDaysFromNow: 40,
    revokedDaysAgo: 91,
  });
  await setSessionAge(oldRevokedAndExpired.sessionId, {
    createdDaysAgo: 120,
    expiresDaysFromNow: -45,
    absoluteExpiresDaysFromNow: -40,
    revokedDaysAgo: 91,
  });

  assert.equal(await countEligibleExpiredAuthSessions(), expiredCountBefore);
  assert.equal(
    await countEligibleRevokedAuthSessions(),
    revokedCountBefore + 2,
  );

  const result = await deleteEligibleAuthSessionsBatch(250);

  assert.ok(result.sessionsDeleted >= 2);
  assert.equal(await sessionExists(recentlyRevoked.sessionId), true);
  assert.equal(
    await sessionExists(oldRevokedWithFutureExpiry.sessionId),
    false,
  );
  assert.equal(await sessionExists(oldRevokedAndExpired.sessionId), false);
});

test("active sessions are not eligible for cleanup", async () => {
  const active = await createTestSession();

  const expiredCount = await countEligibleExpiredAuthSessions();
  const revokedCount = await countEligibleRevokedAuthSessions();
  const result = await deleteEligibleAuthSessionsBatch(250);

  assert.equal(result.sessionsDeleted, 0);
  assert.equal(await countEligibleExpiredAuthSessions(), expiredCount);
  assert.equal(await countEligibleRevokedAuthSessions(), revokedCount);
  assert.equal(await sessionExists(active.sessionId), true);
});

test("refresh-token history is removed only through the session cascade", async () => {
  const session = await createTestSession();
  const consumedTokenHash = hashRefreshToken(generateRefreshToken());

  await pool.query(
    `INSERT INTO auth_session_refresh_token_history (
       session_id,
       refresh_token_hash
     )
     VALUES ($1, $2)`,
    [session.sessionId, consumedTokenHash],
  );
  await setSessionAge(session.sessionId, {
    createdDaysAgo: 90,
    expiresDaysFromNow: -31,
    absoluteExpiresDaysFromNow: 20,
  });

  const result = await deleteEligibleAuthSessionsBatch(250);
  const historyResult = await pool.query(
    `SELECT 1
     FROM auth_session_refresh_token_history
     WHERE session_id = $1`,
    [session.sessionId],
  );

  assert.ok(result.sessionsDeleted >= 1);
  assert.equal(result.refreshHistoryRowsDeleted, 1);
  assert.equal(historyResult.rowCount, 0);
});

test("cleanup batches are bounded and repeated runs are idempotent", async () => {
  const sessions = await Promise.all([
    createTestSession(),
    createTestSession(),
    createTestSession(),
  ]);

  for (const session of sessions) {
    await setSessionAge(session.sessionId, {
      createdDaysAgo: 90,
      expiresDaysFromNow: -31,
      absoluteExpiresDaysFromNow: 20,
    });
  }

  const firstBatch = await deleteEligibleAuthSessionsBatch(2);
  const secondBatch = await deleteEligibleAuthSessionsBatch(2);
  const repeatedBatch = await deleteEligibleAuthSessionsBatch(2);

  assert.ok(firstBatch.sessionsDeleted <= 2);
  assert.ok(secondBatch.sessionsDeleted <= 2);
  assert.equal(firstBatch.sessionsDeleted + secondBatch.sessionsDeleted, 3);
  assert.equal(repeatedBatch.sessionsDeleted, 0);
});

test("cleanup skips an eligible row locked by the refresh replay lookup", async () => {
  const session = await createTestSession();
  const consumedTokenHash = hashRefreshToken(generateRefreshToken());
  await pool.query(
    `INSERT INTO auth_session_refresh_token_history (
       session_id,
       refresh_token_hash
     )
     VALUES ($1, $2)`,
    [session.sessionId, consumedTokenHash],
  );
  await setSessionAge(session.sessionId, {
    createdDaysAgo: 90,
    expiresDaysFromNow: -31,
    absoluteExpiresDaysFromNow: 20,
  });

  const refreshClient = await pool.connect();

  try {
    await refreshClient.query("BEGIN");
    await refreshClient.query(
      `SELECT session.id
       FROM auth_session_refresh_token_history AS history
       JOIN auth_sessions AS session
         ON session.id = history.session_id
       WHERE history.refresh_token_hash = $1
       FOR UPDATE OF session`,
      [consumedTokenHash],
    );

    const skipped = await deleteEligibleAuthSessionsBatch(250);

    assert.equal(skipped.sessionsDeleted, 0);
    assert.equal(await sessionExists(session.sessionId), true);

    await refreshClient.query("COMMIT");
  } catch (error: unknown) {
    await refreshClient.query("ROLLBACK");
    throw error;
  } finally {
    refreshClient.release();
  }

  const nextBatch = await deleteEligibleAuthSessionsBatch(250);
  assert.ok(nextBatch.sessionsDeleted >= 1);
  assert.equal(await sessionExists(session.sessionId), false);
});

test("refresh endpoint still rejects a replayed token after retained session cleanup", async () => {
  const session = await createTestSession();
  const nextRefreshTokenHash = hashRefreshToken(generateRefreshToken());

  const rotationResult = await rotateAuthSession(
    session.refreshTokenHash,
    nextRefreshTokenHash,
  );
  assert.equal(rotationResult.status, "rotated");

  await setSessionAge(session.sessionId, {
    createdDaysAgo: 120,
    expiresDaysFromNow: -31,
    absoluteExpiresDaysFromNow: 20,
  });

  const cleanupResult = await deleteEligibleAuthSessionsBatch(250);
  assert.ok(cleanupResult.sessionsDeleted >= 1);

  const response = await request(app)
    .post("/api/v1/auth/refresh")
    .send({ refreshToken: session.refreshToken });

  assert.equal(response.status, 401);
  assert.equal(response.body.code, "INVALID_REFRESH_TOKEN");
});
