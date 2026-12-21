/** Finds the Claude Code sessions on this machine and the transcript of each, and lists them. */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

import {
  nameFromArgs,
  readSessionRecord,
  readTail,
  reportFor,
  type SessionRecord,
} from "@atlas/collector";

import { lastLines } from "./tail";

const HOME = homedir();

/** The folder Claude Code keeps a working folder's transcripts in. */
export const projectDir = (cwd: string) =>
  join(HOME, ".claude", "projects", cwd.replace(/[/.]/g, "-"));

/** Sessions from their records, and screen-run ones from their command lines. */
export function sessions(): Session[] {
  const out = new Map<number, Session>();
  fromRecords(out);
  fromCommandLines(out);
  return [...out.values()];
}

/** A session and the path of its transcript, when it has one. */
export interface Session {
  record: SessionRecord;
  transcript: string | null;
}

/** Sessions that keep a record in ~/.claude/sessions. */
function fromRecords(out: Map<number, Session>): void {
  const dir = join(HOME, ".claude", "sessions");
  for (const f of existsSync(dir) ? readdirSync(dir) : []) {
    if (!f.endsWith(".json")) continue;
    try {
      const record = readSessionRecord(
        JSON.parse(readFileSync(join(dir, f), "utf8")),
      );
      if (!record?.cwd) continue;
      const t = join(projectDir(record.cwd), `${record.sessionId}.jsonl`);
      out.set(record.pid, { record, transcript: existsSync(t) ? t : null });
    } catch {
      // a record being rewritten
    }
  }
}

/** Screen-run sessions without a record, found by their command lines. */
function fromCommandLines(out: Map<number, Session>): void {
  const ps = new TextDecoder().decode(
    Bun.spawnSync(["ps", "-axo", "pid=,args="]).stdout,
  );
  for (const line of ps.split("\n")) {
    const m = /^\s*(\d+)\s+(\S*\/)?claude\s(.*)$/.exec(line);
    if (!m) continue;
    const pid = Number(m[1]);
    if (out.has(pid)) continue;
    const args = m[3] ?? "";
    const name = nameFromArgs(args);
    if (!name) continue;
    const lsof = new TextDecoder().decode(
      Bun.spawnSync(["lsof", "-a", "-p", String(pid), "-d", "cwd", "-Fn"])
        .stdout,
    );
    const cwd = /^n(.+)$/m.exec(lsof)?.[1] ?? null;
    let transcript: string | null = null;
    const resume = /--resume\s+([0-9a-f-]{36})/.exec(args)?.[1];
    if (cwd) {
      const p = projectDir(cwd);
      if (resume && existsSync(join(p, `${resume}.jsonl`)))
        transcript = join(p, `${resume}.jsonl`);
      else if (existsSync(p)) {
        // The newest transcript in the session's folder; a fresh session writes a new one.
        const newest = readdirSync(p)
          .filter((f) => f.endsWith(".jsonl"))
          .map((f) => ({ f, t: statSync(join(p, f)).mtimeMs }))
          .sort((a, b) => b.t - a.t)[0];
        transcript = newest ? join(p, newest.f) : null;
      }
    }
    out.set(pid, {
      record: { pid, sessionId: resume ?? "", name, state: null, cwd },
      transcript,
    });
  }
}

/** Each session as this machine sees it, for checking the collector. Prints only safe fields. */
export function list(tailLines: number) {
  const now = new Date();
  for (const { record, transcript } of sessions()) {
    const r = reportFor(
      record,
      readTail(transcript ? lastLines(transcript, tailLines) : []),
      now,
    );
    console.log(
      [
        r?.name ?? "(no safe name)",
        r?.status ?? "-",
        r?.note ?? "",
        record.state ?? "no record",
        transcript ? "transcript" : "no transcript",
      ].join(" | "),
    );
  }
}
