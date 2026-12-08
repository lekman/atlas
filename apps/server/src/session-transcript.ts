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

/** The bytes read from the end of a transcript: enough for its last turns. */
const TAIL_BYTES = 256 * 1024;

/** The last whole lines of a file of `size` bytes. Throws when it cannot be read. */
export function lastLines(path: string, size: number): string[] {
  const length = Math.min(size, TAIL_BYTES);
  const buffer = Buffer.alloc(length);
  const file = openSync(path, "r");
  try {
    readSync(file, buffer, 0, length, size - length);
  } finally {
    closeSync(file);
  }
  const lines = buffer.toString("utf8").split("\n");
  // The first line is cut when the read starts inside the file.
  return size > length ? lines.slice(1) : lines;
}

/** The usage limit a session's transcript under `projects` ends in, or null. */
export type LimitReader = (
  projects: string | null,
  session: Session,
) => UsageLimit | null;

/**
 * The usage limit a session's transcript ends in, hit after its process
 * started, or null. Reads are cached by the file's size and change time.
 */
export function createLimitReader(): LimitReader {
  const cache = new Map<
    string,
    { size: number; changed: number; limit: UsageLimit | null }
  >();
  return (projects, session) => {
    if (!projects || !session.cwd || !session.sessionId) return null;
    const path = transcriptPath(projects, session.cwd, session.sessionId);
    let size: number;
    let changed: number;
    try {
      const stat = statSync(path);
      size = stat.size;
      changed = stat.mtimeMs;
      // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: removed in the next commit
    } catch {
      return null;
    }
    const cached = cache.get(path);
    let limit: UsageLimit | null;
    if (cached && cached.size === size && cached.changed === changed)
      limit = cached.limit;
    else {
      try {
        limit = readTail(lastLines(path, size)).usageLimit;
      } catch {
        limit = null;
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
