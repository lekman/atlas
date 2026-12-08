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
