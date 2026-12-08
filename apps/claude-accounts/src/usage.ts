/** What the transcripts say about an account's usage limit. */
import {
  readTail,
  usageLimitIsActive,
  type UsageLimit,
} from "@atlas/collector";

/** One session record in an account folder, with the end of its transcript. */
export interface SessionTail {
  /** When the process started, in milliseconds since 1970, when the record gives it. */
  startedAt: number | null;
  /** The last lines of the session's transcript, or none when it has none. */
  lines: readonly string[];
}

/**
 * The account's current usage limit: the newest one any of its sessions'
 * transcripts ends in that still holds at `now`. A limit hit before a
 * session's process started belongs to an earlier run, possibly under
 * another account, and is ignored, as the Atlas server does.
 */
export function accountUsageLimit(
  sessions: readonly SessionTail[],
  now: Date,
): UsageLimit | null {
  let newest: UsageLimit | null = null;
  for (const session of sessions) {
    const limit = readTail(session.lines).usageLimit;
    if (!limit) continue;
    if (session.startedAt !== null && Date.parse(limit.at) < session.startedAt)
      continue;
    if (!usageLimitIsActive(limit, now)) continue;
    if (!newest || limit.at > newest.at) newest = limit;
  }
  return newest;
}
