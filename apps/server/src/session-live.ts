/**
 * The live sessions in every Claude Code configuration folder. A session
 * belongs to the account whose folder holds its file, and a process seen in
 * two folders counts once, in the first.
 */
import { usageLimitIsActive, type UsageLimit } from "@atlas/collector";

import { readSessionDirectory } from "./session-directory";
import type { Session } from "./session-file";
import type { LimitReader } from "./session-transcript";

/**
 * One Claude Code configuration folder: its `sessions/`, its `projects/`
 * (where the transcripts are, or null to read none), and the account name
 * it signs in as (null when no accounts are configured).
 */
export interface SessionFolder {
  account: string | null;
  sessions: string;
  projects: string | null;
}

/** A live session, with the account whose folder holds it and its usage limit. */
export type LiveSession = Session & {
  account: string | null;
  usageLimit: UsageLimit | null;
};

/** What one read of every folder found. */
export interface FoldersRead {
  files: number;
  parsed: number;
  /** The first folder's problem, or `null`. */
  error: string | null;
  live: LiveSession[];
}

/** Every folder's live sessions, each process once, with its account and usage limit. */
export function readFolders(
  folders: readonly SessionFolder[],
  isAlive: (pid: number) => boolean,
  limitOf: LimitReader,
  at: Date,
): FoldersRead {
  let files = 0;
  let parsed = 0;
  let error: string | null = null;
  const live = new Map<number, LiveSession>();
  for (const folder of folders) {
    const read = readSessionDirectory(folder.sessions, isAlive);
    files += read.files;
    parsed += read.parsed;
    error ??= read.error;
    for (const session of read.live) {
      if (live.has(session.pid)) continue;
      const limit = limitOf(folder.projects, session);
      live.set(session.pid, {
        ...session,
        account: folder.account,
        usageLimit: limit && usageLimitIsActive(limit, at) ? limit : null,
      });
    }
  }
  return { files, parsed, error, live: [...live.values()] };
}
