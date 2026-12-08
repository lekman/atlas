import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  lastLines,
  readSessions,
  TAIL_BYTES,
  transcriptPath,
} from "./sessions";

let folder: string;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "claude-accounts-sessions-"));
});

afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

describe("transcriptPath", () => {
  test("names the project folder after the working folder, as Claude Code does", () => {
    expect(transcriptPath("/p", "/work/atlas.app", "s-1")).toBe(
      "/p/-work-atlas-app/s-1.jsonl",
    );
  });
});

describe("lastLines", () => {
  test("gives every line of a short file", () => {
    const path = join(folder, "short.jsonl");
    writeFileSync(path, "one\ntwo\n");
    expect(lastLines(path)).toEqual(["one", "two", ""]);
  });

  test("drops the cut first line of a long file", () => {
    const path = join(folder, "long.jsonl");
    writeFileSync(path, `${"x".repeat(TAIL_BYTES)}\nlast\n`);
    expect(lastLines(path)).toEqual(["last", ""]);
  });

  test("gives no lines for a missing file, without a warning", () => {
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      expect(lastLines(join(folder, "missing.jsonl"))).toEqual([]);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  test("warns on a file that cannot be opened, and gives no lines", () => {
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      writeFileSync(join(folder, "file"), "");
      expect(lastLines(join(folder, "file", "below.jsonl"))).toEqual([]);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]?.[0])).toContain("usage limit");
    } finally {
      warn.mockRestore();
    }
  });
});

describe("readSessions", () => {
  test("gives nothing for a folder without sessions", () => {
    expect(readSessions(folder)).toEqual({ live: 0, tails: [] });
  });

  test("counts live records and reads each transcript tail", () => {
    const sessions = join(folder, "sessions");
    mkdirSync(sessions);
    const record = {
      pid: process.pid,
      sessionId: "s-1",
      cwd: "/work/atlas",
      startedAt: 1700000000000,
    };
    writeFileSync(join(sessions, "1.json"), JSON.stringify(record));
    writeFileSync(join(sessions, "2.json"), "{ not json");
    writeFileSync(join(sessions, "notes.json"), JSON.stringify(record));
    const transcript = transcriptPath(
      join(folder, "projects"),
      "/work/atlas",
      "s-1",
    );
    mkdirSync(join(transcript, ".."), { recursive: true });
    writeFileSync(transcript, "turn\n");
    expect(readSessions(folder)).toEqual({
      live: 1,
      tails: [{ startedAt: 1700000000000, lines: ["turn", ""] }],
    });
  });
});
