/**
 * The sessions one account folder holds: how many are live now, and the
 * last turns of each one's transcript, which `status` reads for a usage
 * limit. It reads the files the way the Atlas server does.
 */
import {
  closeSync,
  fstatSync,
  openSync,
  readdirSync,
  readFileSync,
  readSync,
} from "node:fs";
import { join } from "node:path";

import { readSessionRecord } from "@atlas/collector";

import type { SessionTail } from "./accounts";

/** The bytes read from the end of a transcript: enough for its last turns, as the server reads. */
export const TAIL_BYTES = 256 * 1024;

/** The lines at the end of a file, at most `TAIL_BYTES` of them, without a cut first line. */
export function lastLines(path: string): string[] {
  let file: number;
  try {
    file = openSync(path, "r");
    // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: moved unchanged; the next commit reports the error
  } catch {
    return [];
  }
  try {
    // The size of the file that is open, so a change between two calls cannot mislead the read.
    const size = fstatSync(file).size;
    const length = Math.min(size, TAIL_BYTES);
    const buffer = Buffer.alloc(length);
    readSync(file, buffer, 0, length, size - length);
    const lines = buffer.toString("utf8").split("\n");
    return size > length ? lines.slice(1) : lines;
  } finally {
    closeSync(file);
  }
}

/** The transcript path Claude Code uses, as the Atlas server's `transcriptPath`. */
export function transcriptPath(
  projects: string,
  cwd: string,
  sessionId: string,
): string {
  return join(projects, cwd.replace(/[/.]/g, "-"), `${sessionId}.jsonl`);
}

function processIsAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as { code?: string }).code === "EPERM";
  }
}

/** The session records in one account folder: how many are live, and each one's transcript tail. */
export function readSessions(folder: string): {
  live: number;
  tails: SessionTail[];
} {
  const directory = join(folder, "sessions");
  let names: string[];
  try {
    names = readdirSync(directory);
  } catch {
    return { live: 0, tails: [] };
  }
  let live = 0;
  const tails: SessionTail[] = [];
  for (const name of names) {
    if (!/^\d+\.json$/.test(name)) continue;
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(join(directory, name), "utf8"));
    } catch {
      continue;
    }
    const record = readSessionRecord(raw);
    if (!record) continue;
    if (processIsAlive(record.pid)) live++;
    const startedAt = (raw as { startedAt?: unknown }).startedAt;
    tails.push({
      startedAt: typeof startedAt === "number" ? startedAt : null,
      lines: record.cwd
        ? lastLines(
            transcriptPath(
              join(folder, "projects"),
              record.cwd,
              record.sessionId,
            ),
          )
        : [],
    });
  }
  return { live, tails };
}
