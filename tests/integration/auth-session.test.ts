import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import assert from "node:assert/strict";

import { pool } from "../../src/config/database";
import {
  createAuthSession,
  isAuthSessionActive,
  rotateAuthSession,
  revokeAuthSession,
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
  userId: string;
  refreshToken: string;
  refreshTokenHash: string;
}> {
  const userId = await getSeededAdminId();
  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashRefreshToken(refreshToken);

  const sessionId = await createAuthSession(userId, refreshTokenHash);

  createdSessionIds.push(sessionId);

  return {
    sessionId,
    userId,
    refreshToken,
    refreshTokenHash,
  };
}

// Clean up only sessions created by this test file.
after(async () => {
  try {
    if (createdSessionIds.length > 0) {
      await pool.query(
        `DELETE FROM auth_sessions
         WHERE id = ANY($1::uuid[])`,
        [createdSessionIds],
      );
    }
  } finally {
    await pool.end();
  }
});

test("refresh tokens are random and their hashes are deterministic", () => {
  const firstToken = generateRefreshToken();
  const secondToken = generateRefreshToken();

  assert.notEqual(firstToken, secondToken);
  assert.match(firstToken, /^[A-Za-z0-9_-]{86}$/);

  const firstHash = hashRefreshToken(firstToken);

  assert.equal(hashRefreshToken(firstToken), firstHash);
  assert.match(firstHash, /^[a-f0-9]{64}$/);
  assert.notEqual(hashRefreshToken(secondToken), firstHash);
});

test("creates an active authentication session", async () => {
  const session = await createTestSession();

  const expirationResult = await pool.query<{
    absolute_expiration_matches: boolean;
    idle_expiration_matches: boolean;
  }>(
    `SELECT
       absolute_expires_at = created_at + INTERVAL '90 days'
         AS absolute_expiration_matches,
       expires_at = created_at + INTERVAL '30 days'
         AS idle_expiration_matches
     FROM auth_sessions
     WHERE id = $1`,
    [session.sessionId],
  );
  assert.equal(expirationResult.rows[0]?.absolute_expiration_matches, true);
  assert.equal(expirationResult.rows[0]?.idle_expiration_matches, true);

  assert.equal(
    await isAuthSessionActive(session.sessionId, session.userId),
    true,
  );

  assert.equal(await isAuthSessionActive(randomUUID(), session.userId), false);
});

test("rotates refresh tokens and rejects reuse of the previous token", async () => {
  const session = await createTestSession();
  const expirationBeforeRotation = await pool.query<{
    expires_at: Date;
    absolute_expires_at: Date;
  }>(
    `SELECT expires_at, absolute_expires_at
     FROM auth_sessions
     WHERE id = $1`,
    [session.sessionId],
  );

  const nextRefreshToken = generateRefreshToken();
  const nextRefreshTokenHash = hashRefreshToken(nextRefreshToken);

  const rotatedSession = await rotateAuthSession(
    session.refreshTokenHash,
    nextRefreshTokenHash,
  );

  assert.deepEqual(rotatedSession, {
    status: "rotated",
    session: {
      id: session.sessionId,
      user_id: session.userId,
    },
  });

  const expirationAfterRotation = await pool.query<{
    expires_at: Date;
    absolute_expires_at: Date;
  }>(
    `SELECT expires_at, absolute_expires_at
     FROM auth_sessions
     WHERE id = $1`,
    [session.sessionId],
  );
  assert.ok(
    expirationAfterRotation.rows[0]!.expires_at >
      expirationBeforeRotation.rows[0]!.expires_at,
  );
  assert.equal(
    expirationAfterRotation.rows[0]?.absolute_expires_at.getTime(),
    expirationBeforeRotation.rows[0]?.absolute_expires_at.getTime(),
  );

  const historyResult = await pool.query(
    `SELECT refresh_token_hash
     FROM auth_session_refresh_token_history
     WHERE session_id = $1`,
    [session.sessionId],
  );
  assert.deepEqual(
    historyResult.rows.map((row) => row.refresh_token_hash.trim()),
    [session.refreshTokenHash],
  );

  assert.deepEqual(
    await rotateAuthSession(
      session.refreshTokenHash,
      hashRefreshToken(generateRefreshToken()),
    ),
    { status: "replay" },
  );

  assert.equal(
    await isAuthSessionActive(session.sessionId, session.userId),
    false,
  );
});

test("refresh caps idle expiration at the absolute expiration", async () => {
  const session = await createTestSession();
  await pool.query(
    `UPDATE auth_sessions
     SET
       expires_at = NOW() + INTERVAL '5 days',
       absolute_expires_at = NOW() + INTERVAL '5 days'
     WHERE id = $1`,
    [session.sessionId],
  );

  const rotationResult = await rotateAuthSession(
    session.refreshTokenHash,
    hashRefreshToken(generateRefreshToken()),
  );

  assert.equal(rotationResult.status, "rotated");

  const expirationResult = await pool.query<{
    expires_at: Date;
    absolute_expires_at: Date;
    expires_at_matches_absolute: boolean;
  }>(
    `SELECT
       expires_at,
       absolute_expires_at,
       expires_at = absolute_expires_at AS expires_at_matches_absolute
     FROM auth_sessions
     WHERE id = $1`,
    [session.sessionId],
  );
  assert.equal(expirationResult.rows[0]?.expires_at_matches_absolute, true);
});

test("an absolute-expired session is inactive despite a future idle expiration", async () => {
  const session = await createTestSession();
  await pool.query(
    `UPDATE auth_sessions
     SET absolute_expires_at = NOW() - INTERVAL '1 day'
     WHERE id = $1`,
    [session.sessionId],
  );

  const idleExpiration = await pool.query<{ is_future: boolean }>(
    `SELECT expires_at > NOW() AS is_future
     FROM auth_sessions
     WHERE id = $1`,
    [session.sessionId],
  );
  assert.equal(idleExpiration.rows[0]?.is_future, true);

  assert.equal(
    await isAuthSessionActive(session.sessionId, session.userId),
    false,
  );
});

test("refresh rejects an absolute-expired session without rotating its token", async () => {
  const session = await createTestSession();
  await pool.query(
    `UPDATE auth_sessions
     SET absolute_expires_at = NOW() - INTERVAL '1 day'
     WHERE id = $1`,
    [session.sessionId],
  );

  assert.deepEqual(
    await rotateAuthSession(
      session.refreshTokenHash,
      hashRefreshToken(generateRefreshToken()),
    ),
    { status: "invalid" },
  );

  const currentTokenResult = await pool.query<{ refresh_token_hash: string }>(
    `SELECT refresh_token_hash
     FROM auth_sessions
     WHERE id = $1`,
    [session.sessionId],
  );
  assert.equal(
    currentTokenResult.rows[0]?.refresh_token_hash.trim(),
    session.refreshTokenHash,
  );
});

test("unknown refresh tokens do not revoke a session", async () => {
  const session = await createTestSession();

  assert.deepEqual(
    await rotateAuthSession(
      hashRefreshToken(generateRefreshToken()),
      hashRefreshToken(generateRefreshToken()),
    ),
    { status: "invalid" },
  );
  assert.equal(
    await isAuthSessionActive(session.sessionId, session.userId),
    true,
  );
});

test("replay only revokes the session that consumed the token", async () => {
  const firstSession = await createTestSession();
  const secondSession = await createTestSession();

  assert.equal(firstSession.userId, secondSession.userId);

  assert.equal(
    (
      await rotateAuthSession(
        firstSession.refreshTokenHash,
        hashRefreshToken(generateRefreshToken()),
      )
    ).status,
    "rotated",
  );
  assert.equal(
    (
      await rotateAuthSession(
        firstSession.refreshTokenHash,
        hashRefreshToken(generateRefreshToken()),
      )
    ).status,
    "replay",
  );

  assert.equal(
    await isAuthSessionActive(firstSession.sessionId, firstSession.userId),
    false,
  );
  assert.equal(
    await isAuthSessionActive(secondSession.sessionId, secondSession.userId),
    true,
  );
});

test("concurrent refresh reuse rotates once then revokes the session", async () => {
  const session = await createTestSession();
  const [firstResult, secondResult] = await Promise.all([
    rotateAuthSession(
      session.refreshTokenHash,
      hashRefreshToken(generateRefreshToken()),
    ),
    rotateAuthSession(
      session.refreshTokenHash,
      hashRefreshToken(generateRefreshToken()),
    ),
  ]);

  assert.deepEqual([firstResult.status, secondResult.status].sort(), [
    "replay",
    "rotated",
  ]);
  assert.equal(
    await isAuthSessionActive(session.sessionId, session.userId),
    false,
  );
});

test("revokes an authentication session and prevents reuse", async () => {
  const session = await createTestSession();

  assert.equal(await revokeAuthSession(session.refreshTokenHash), true);

  assert.equal(
    await isAuthSessionActive(session.sessionId, session.userId),
    false,
  );

  assert.equal(await revokeAuthSession(session.refreshTokenHash), false);

  assert.deepEqual(
    await rotateAuthSession(
      session.refreshTokenHash,
      hashRefreshToken(generateRefreshToken()),
    ),
    { status: "invalid" },
  );
});
