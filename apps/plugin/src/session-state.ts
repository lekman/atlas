/**
 * What the hook reads and keeps on disk: the session's name from Claude
 * Code's session records, and one empty file per vessel the session has
 * out, so subagents that start together never race on one file.
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

import { safeName } from "./plan";

/**
 * The session's name from its record in the Claude configuration folder's
 * `sessions`, or null. The folder is `configuration` when a session runs
 * under another account's CLAUDE_CONFIG_DIR, and `<home>/.claude` otherwise.
 */
export function sessionName(
  home: string,
  sessionId: string,
  configuration?: string,
): string | null {
  const folder = join(configuration || join(home, ".claude"), "sessions");
  if (!existsSync(folder)) return null;
  for (const file of readdirSync(folder)) {
    if (!file.endsWith(".json")) continue;
    try {
      const record = JSON.parse(readFileSync(join(folder, file), "utf8"));
      if (record?.sessionId === sessionId) return safeName(record.name);
    } catch {
      // a record being written; the next one may be ours
    }
  }
  return null;
}

const vesselFolder = (state: string, sessionId: string) =>
  join(state, "vessels", sessionId);

/** The vessel ids this session has out, from the files under `<state>/vessels`. */
export function trackedVessels(state: string, sessionId: string): string[] {
  const folder = vesselFolder(state, sessionId);
  return existsSync(folder) ? readdirSync(folder) : [];
}

/** Starts tracking `track` and stops tracking `untrack`; removes the session's folder once empty. */
export function rememberVessels(
  state: string,
  sessionId: string,
  track: string[],
  untrack: string[],
): void {
  const folder = vesselFolder(state, sessionId);
  for (const id of track) {
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, id), "");
  }
  for (const id of untrack) rmSync(join(folder, id), { force: true });
  if (existsSync(folder) && readdirSync(folder).length === 0)
    rmSync(folder, { recursive: true, force: true });
}
