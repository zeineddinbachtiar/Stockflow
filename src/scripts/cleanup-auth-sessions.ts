import { performance } from "node:perf_hooks";

import {
  AUTH_SESSION_CLEANUP_MAX_BATCH_SIZE,
  AUTH_SESSION_CLEANUP_MIN_BATCH_SIZE,
  countEligibleExpiredAuthSessions,
  countEligibleRevokedAuthSessions,
  deleteEligibleAuthSessionsBatch,
} from "../repositories/auth-session-cleanup.repositories";
import type { AuthSessionCleanupBatchResult } from "../repositories/auth-session-cleanup.repositories";
import { pool } from "../config/database";
import { getSafeErrorMetadata } from "../utils/logger";

const DEFAULT_BATCH_SIZE = 100;
const DEFAULT_MAX_BATCHES = 10;
const MAX_BATCHES_PER_INVOCATION = 1_000;

export interface AuthSessionCleanupOptions {
  execute: boolean;
  batchSize: number;
  maxBatches: number;
  help: boolean;
}

export interface AuthSessionCleanupReport {
  eligibleExpiredSessions: number;
  eligibleRevokedSessions: number;
  sessionsDeleted: number;
  refreshHistoryRowsDeleted: number;
  batches: number;
  eligibleSessionsRemaining: number;
  batchLimitReached: boolean;
}

export interface AuthSessionCleanupProgress {
  eligibleExpiredSessions: number;
  eligibleRevokedSessions: number;
  sessionsDeleted: number;
  refreshHistoryRowsDeleted: number;
  batches: number;
}

export interface AuthSessionCleanupOperations {
  countEligibleExpiredAuthSessions: () => Promise<number>;
  countEligibleRevokedAuthSessions: () => Promise<number>;
  deleteEligibleAuthSessionsBatch: (
    batchSize: number,
  ) => Promise<AuthSessionCleanupBatchResult>;
}

const DEFAULT_OPERATIONS: AuthSessionCleanupOperations = {
  countEligibleExpiredAuthSessions,
  countEligibleRevokedAuthSessions,
  deleteEligibleAuthSessionsBatch,
};

function parseIntegerOption(
  name: string,
  value: string,
  minimum: number,
  maximum: number,
): number {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < minimum || parsed > maximum) {
    throw new RangeError(
      `${name} must be an integer between ${minimum} and ${maximum}.`,
    );
  }

  return parsed;
}

export function parseCleanupOptions(
  args: readonly string[],
): AuthSessionCleanupOptions {
  const options: AuthSessionCleanupOptions = {
    execute: false,
    batchSize: DEFAULT_BATCH_SIZE,
    maxBatches: DEFAULT_MAX_BATCHES,
    help: false,
  };
  const seenOptions = new Set<string>();

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];

    if (!argument) {
      continue;
    }

    const separatorIndex = argument.indexOf("=");
    const name =
      separatorIndex === -1 ? argument : argument.slice(0, separatorIndex);
    const inlineValue =
      separatorIndex === -1 ? undefined : argument.slice(separatorIndex + 1);

    if (seenOptions.has(name)) {
      throw new Error(`${name} may only be specified once.`);
    }
    seenOptions.add(name);

    if (name === "--help") {
      if (inlineValue !== undefined) {
        throw new Error("--help does not accept a value.");
      }
      options.help = true;
      continue;
    }

    if (name === "--execute") {
      if (inlineValue !== undefined) {
        throw new Error("--execute does not accept a value.");
      }
      options.execute = true;
      continue;
    }

    if (name !== "--batch-size" && name !== "--max-batches") {
      throw new Error(`Unknown option: ${name}.`);
    }

    const value = inlineValue ?? args[index + 1];

    if (!value || value.startsWith("--")) {
      throw new Error(`${name} requires an integer value.`);
    }

    if (inlineValue === undefined) {
      index += 1;
    }

    if (name === "--batch-size") {
      options.batchSize = parseIntegerOption(
        name,
        value,
        AUTH_SESSION_CLEANUP_MIN_BATCH_SIZE,
        AUTH_SESSION_CLEANUP_MAX_BATCH_SIZE,
      );
    } else {
      options.maxBatches = parseIntegerOption(
        name,
        value,
        1,
        MAX_BATCHES_PER_INVOCATION,
      );
    }
  }

  return options;
}

function assertValidOptions(options: AuthSessionCleanupOptions): void {
  parseIntegerOption(
    "--batch-size",
    String(options.batchSize),
    AUTH_SESSION_CLEANUP_MIN_BATCH_SIZE,
    AUTH_SESSION_CLEANUP_MAX_BATCH_SIZE,
  );
  parseIntegerOption(
    "--max-batches",
    String(options.maxBatches),
    1,
    MAX_BATCHES_PER_INVOCATION,
  );
}

export async function runCleanup(
  options: AuthSessionCleanupOptions,
  operations: AuthSessionCleanupOperations = DEFAULT_OPERATIONS,
  onProgress?: (progress: AuthSessionCleanupProgress) => void,
): Promise<AuthSessionCleanupReport> {
  assertValidOptions(options);

  const [eligibleExpiredSessions, eligibleRevokedSessions] = await Promise.all([
    operations.countEligibleExpiredAuthSessions(),
    operations.countEligibleRevokedAuthSessions(),
  ]);

  let sessionsDeleted = 0;
  let refreshHistoryRowsDeleted = 0;
  let batches = 0;

  const reportProgress = () => {
    onProgress?.({
      eligibleExpiredSessions,
      eligibleRevokedSessions,
      sessionsDeleted,
      refreshHistoryRowsDeleted,
      batches,
    });
  };

  reportProgress();

  if (options.execute) {
    while (batches < options.maxBatches) {
      const batch = await operations.deleteEligibleAuthSessionsBatch(
        options.batchSize,
      );
      batches += 1;
      sessionsDeleted += batch.sessionsDeleted;
      refreshHistoryRowsDeleted += batch.refreshHistoryRowsDeleted;
      reportProgress();

      if (batch.sessionsDeleted === 0) {
        break;
      }
    }
  }

  const [remainingExpiredSessions, remainingRevokedSessions] = options.execute
    ? await Promise.all([
        operations.countEligibleExpiredAuthSessions(),
        operations.countEligibleRevokedAuthSessions(),
      ])
    : [eligibleExpiredSessions, eligibleRevokedSessions];
  const eligibleSessionsRemaining =
    remainingExpiredSessions + remainingRevokedSessions;

  return {
    eligibleExpiredSessions,
    eligibleRevokedSessions,
    sessionsDeleted,
    refreshHistoryRowsDeleted,
    batches,
    eligibleSessionsRemaining,
    batchLimitReached:
      options.execute &&
      batches === options.maxBatches &&
      eligibleSessionsRemaining > 0,
  };
}

function printUsage(): void {
  console.log(
    [
      "Usage: npm run auth-sessions:cleanup -- [--execute] [--batch-size N] [--max-batches N]",
      "",
      "Defaults to dry-run. --execute is required to delete sessions.",
      `Batch size: ${AUTH_SESSION_CLEANUP_MIN_BATCH_SIZE}-${AUTH_SESSION_CLEANUP_MAX_BATCH_SIZE} (default ${DEFAULT_BATCH_SIZE}).`,
      `Maximum batches: 1-${MAX_BATCHES_PER_INVOCATION} (default ${DEFAULT_MAX_BATCHES}).`,
    ].join("\n"),
  );
}

function printReport(
  report: AuthSessionCleanupProgress,
  execute: boolean,
): void {
  console.log(`Mode: ${execute ? "execute" : "dry-run"}`);
  console.log(`Eligible expired sessions: ${report.eligibleExpiredSessions}`);
  console.log(`Eligible revoked sessions: ${report.eligibleRevokedSessions}`);
  console.log(`Sessions deleted: ${report.sessionsDeleted}`);
  console.log(
    `Refresh-history rows removed by cascade: ${report.refreshHistoryRowsDeleted}`,
  );
  console.log(`Batch count: ${report.batches}`);
}

function printFinalReport(
  report: AuthSessionCleanupReport,
  execute: boolean,
): void {
  printReport(report, execute);
  console.log(
    `Eligible sessions remaining: ${report.eligibleSessionsRemaining}`,
  );
  console.log(`Batch limit reached: ${report.batchLimitReached}`);
}

async function main(args: readonly string[]): Promise<void> {
  const startedAt = performance.now();
  let exitCode = 0;
  let options: AuthSessionCleanupOptions | undefined;
  let progress: AuthSessionCleanupProgress | undefined;

  try {
    options = parseCleanupOptions(args);

    if (options.help) {
      printUsage();
    } else {
      const report = await runCleanup(options, DEFAULT_OPERATIONS, (next) => {
        progress = next;
      });
      printFinalReport(report, options.execute);
    }
  } catch (error: unknown) {
    if (options && progress) {
      printReport(progress, options.execute);
    }
    console.error(
      "Authentication session cleanup failed.",
      getSafeErrorMetadata(error),
    );
    exitCode = 1;
  } finally {
    try {
      await pool.end();
    } catch (error: unknown) {
      console.error(
        "Could not close authentication cleanup database resources.",
        getSafeErrorMetadata(error),
      );
      exitCode = 1;
    }

    console.log(`Duration: ${(performance.now() - startedAt).toFixed(1)} ms`);
  }

  process.exitCode = exitCode;
}

if (require.main === module) {
  void main(process.argv.slice(2));
}
