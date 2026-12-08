/**
 * One read of a sessions folder: every `<pid>.json` in it, parsed, with the
 * sessions whose process is still alive. A file can outlive its process, so
 * a session counts only while its process is alive.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { parseSessionFile, type Session } from "./session-file";

/** The session file name: the process id, then `.json`. */
const sessionFileName = /^(\d+)\.json$/;

/**
 * Whether a process is alive, by sending it signal 0. A process of another
 * user answers "not permitted", which still means it exists.
 */
export function processIsAlive(pid: number): boolean {
  if (!Number.isSafeInteger(pid) || pid < 1) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as { code?: string }).code === "EPERM";
  }
}

/** What one read of the sessions folder found. */
export interface SessionRead {
  /** Session files in the folder, whether or not they parsed. */
  files: number;
  /** Files that parsed, live or not. */
  parsed: number;
  /** Parsed sessions whose process is alive. */
  live: Session[];
  /** Why the folder could not be used, or `null`. */
  error: string | null;
}

/** Reads every `<pid>.json` in `directory`. Never throws. */
export function readSessionDirectory(
  directory: string,
  isAlive: (pid: number) => boolean,
): SessionRead {
  let names: string[];
  try {
    names = readdirSync(directory);
  } catch {
    return {
      files: 0,
      parsed: 0,
      live: [],
      error: "the sessions folder cannot be read",
    };
  }
  let files = 0;
  let parsed = 0;
  const live: Session[] = [];
  for (const name of names) {
    const match = sessionFileName.exec(name);
    if (!match?.[1]) continue;
    files++;
    let text: string;
    try {
      text = readFileSync(join(directory, name), "utf8");
    } catch {
      // Removed between the listing and the read: the session ended.
      continue;
    }
    const session = parseSessionFile(text, Number(match[1]));
    if (!session) continue;
    parsed++;
    if (isAlive(session.pid)) live.push(session);
  }
  const error =
    files > 0 && parsed === 0
      ? "no session file has the expected shape; Claude Code may have changed it"
      : null;
  return { files, parsed, live, error };
}
