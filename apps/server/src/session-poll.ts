/**
 * One poll of the session reader: reads every folder, applies what changed
 * once connected, and keeps the health. The log holds counts and problems
 * only, never a session's name or folder.
 */
import { applyRead } from "./session-assign";
import { unappliedHealth } from "./session-health";
import { readFolders } from "./session-live";
import type { SessionReaderContext } from "./session-reader-context";

/** Logs a problem once, until it changes or clears. */
export function reportProblem(
  context: SessionReaderContext,
  problem: string | null,
): void {
  if (problem && problem !== context.reported)
    context.log(`sessions: ${problem}`);
  context.reported = problem;
}

/** Reads the folders and applies what changed. Failures go to health and the log. */
export function pollSessions(context: SessionReaderContext): void {
  const at = context.now();
  const read = readFolders(
    context.folders,
    context.isAlive,
    context.limitOf,
    at,
  );
  const counts = {
    source: "files" as const,
    files: read.files,
    live: read.live.length,
    limited: read.live.filter((session) => session.usageLimit).length,
    skipped: read.files - read.parsed,
    lastReadAt: at.toISOString(),
  };
  if (read.error) {
    // Without a usable read nothing is known, so no agent is changed.
    context.agentStates = undefined;
    context.health = unappliedHealth(counts, read.error);
    reportProblem(context, read.error);
    return;
  }
  if (!context.connection) {
    context.health = unappliedHealth(counts, null);
    return;
  }
  try {
    const applied = applyRead(context, read.live, at);
    context.health = { ...counts, ok: true, ...applied };
    reportProblem(context, applied.error);
  } catch {
    context.agentStates = undefined;
    const error = "the sessions could not be applied";
    context.health = unappliedHealth(counts, error);
    reportProblem(context, error);
  }
}

/** The problem reported when a poll throws past its own handling. */
const POLL_FAILED = "the sessions could not be read";

/**
 * Polls, and when the poll throws, reports failed health and no agent
 * sessions, since nothing is known then. Never throws: a timer calls it.
 */
export function pollSafely(context: SessionReaderContext): void {
  try {
    pollSessions(context);
  } catch {
    context.agentStates = undefined;
    context.health = { ...context.health, ok: false, error: POLL_FAILED };
    try {
      reportProblem(context, POLL_FAILED);
    } catch {
      // The log itself failed; health still says what went wrong.
    }
  }
}
