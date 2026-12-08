/** The session reader's health, and the health of a read that applied nothing. */

/** What `GET /api/health` reports about sessions. Counts only, never a name. */
export interface SessionHealth {
  source: "files" | "none";
  /** The folder could be read and, when it holds session files, at least one parsed. */
  ok: boolean;
  /** Session files at the latest read. */
  files: number;
  /** Sessions whose process is alive. */
  live: number;
  /** Live sessions that matched a roster agent. */
  matched: number;
  /** Live sessions that matched no agent and are docked at home. */
  unknownDocked: number;
  /** Live sessions that matched two agents equally, and so changed nothing. */
  ambiguous: number;
  /** Live sessions whose transcript shows a usage limit that still holds. */
  limited: number;
  /** Session files left out at the latest read, because they did not parse. */
  skipped: number;
  /** When the folder was last read, or `null`. */
  lastReadAt: string | null;
  error: string | null;
}

/** The health reported when no sessions folder is configured. */
export const noSessionSource: SessionHealth = {
  source: "none",
  ok: true,
  files: 0,
  live: 0,
  matched: 0,
  unknownDocked: 0,
  ambiguous: 0,
  limited: 0,
  skipped: 0,
  lastReadAt: null,
  error: null,
};

/** The health before the first read. */
export const notReadYet: SessionHealth = {
  ...noSessionSource,
  source: "files",
  ok: false,
  error: "the sessions folder has not been read yet",
};

/** What one read counted, before any session is matched to an agent. */
export type ReadCounts = Omit<
  SessionHealth,
  "ok" | "matched" | "unknownDocked" | "ambiguous" | "error"
>;

/** The health of a read that applied nothing: failed when `error` is set. */
export function unappliedHealth(
  counts: ReadCounts,
  error: string | null,
): SessionHealth {
  return {
    ...counts,
    ok: error === null,
    matched: 0,
    unknownDocked: 0,
    ambiguous: 0,
    error,
  };
}
