/**
 * Usage limits from transcripts. A session's file says `idle` after it hits
 * a subscription usage limit, and only its transcript says why, so the tail
 * of each live session's transcript is read with `@atlas/collector`.
 */
import { closeSync, openSync, readSync, statSync } from "node:fs";
import { join } from "node:path";

import { readTail, type UsageLimit } from "@atlas/collector";

import type { Session } from "./session-file";

/** The transcript of a session: `<projects>/<cwd with / and . as ->/<sessionId>.jsonl`. */
export function transcriptPath(
  projects: string,
  cwd: string,
  sessionId: string,
): string {
  return join(projects, cwd.replace(/[/.]/g, "-"), `${sessionId}.jsonl`);
}

/** A session id that is one file name: letters, digits, `-` and `_`. */
const sessionIdShape = /^[\w-]+$/;

/** The bytes read from the end of a transcript: enough for its last turns. */
const TAIL_BYTES = 256 * 1024;

/** The last whole lines of a file of `size` bytes. Throws when it cannot be read. */
export function lastLines(path: string, size: number): string[] {
  const length = Math.min(size, TAIL_BYTES);
  const start = size - length;
  // Inside the file, one byte more: the byte before the window says whether
  // the window starts a line.
  const extra = start > 0 ? 1 : 0;
  const buffer = Buffer.alloc(length + extra);
  const file = openSync(path, "r");
  try {
    readSync(file, buffer, 0, length + extra, start - extra);
  } finally {
    closeSync(file);
  }
  const lines = buffer.toString("utf8").split("\n");
  // Inside the file, the first piece is a cut line, or empty when the window starts a line.
  return extra ? lines.slice(1) : lines;
}

/** The usage limit a session's transcript under `projects` ends in, or null. */
export type LimitReader = (
  projects: string | null,
  session: Session,
) => UsageLimit | null;

/** Why a transcript could not be read: its error code, else the error's name. */
function reasonOf(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  if (typeof code === "string") return code;
  return error instanceof Error ? error.name : "unknown error";
}

/** A missing transcript, or a missing folder on its path: the session has written none yet. */
function isMissing(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return code === "ENOENT" || code === "ENOTDIR";
}

/**
 * The usage limit a session's transcript ends in, hit after its process
 * started, or null. Reads are cached by the file's size and change time.
 * A transcript that exists but cannot be read is logged through `log` once
 * per file and reason, without its path, and read as no limit.
 */
export function createLimitReader(log: (line: string) => void): LimitReader {
  const cache = new Map<
    string,
    { size: number; changed: number; limit: UsageLimit | null }
  >();
  const failed = new Set<string>();
  const readFailed = (path: string, error: unknown) => {
    const reason = reasonOf(error);
    if (failed.has(`${path}\n${reason}`)) return;
    failed.add(`${path}\n${reason}`);
    log(`sessions: a transcript cannot be read (${reason})`);
  };
  return (projects, session) => {
    if (!projects || !session.cwd || !session.sessionId) return null;
    // A session id is a UUID; anything else could name a file outside `projects`.
    if (!sessionIdShape.test(session.sessionId)) return null;
    const path = transcriptPath(projects, session.cwd, session.sessionId);
    let size: number;
    let changed: number;
    try {
      const stat = statSync(path);
      size = stat.size;
      changed = stat.mtimeMs;
    } catch (error) {
      if (!isMissing(error)) readFailed(path, error);
      return null;
    }
    const cached = cache.get(path);
    let limit: UsageLimit | null;
    if (cached && cached.size === size && cached.changed === changed)
      limit = cached.limit;
    else {
      try {
        limit = readTail(lastLines(path, size)).usageLimit;
      } catch (error) {
        // Not cached, so the next poll reads it again.
        readFailed(path, error);
        return null;
      }
      cache.set(path, { size, changed, limit });
    }
    if (
      limit &&
      session.startedAt !== undefined &&
      Date.parse(limit.at) < session.startedAt
    )
      return null;
    return limit;
  };
}
