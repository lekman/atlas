import { describe, expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import {
  createLimitReader,
  lastLines,
  transcriptPath,
} from "./session-transcript";
import { limitLine, session } from "./tests/session-fixtures";

const cwd = "/Users/example/work/sample-app";
const noLog = () => {
  throw new Error("nothing should be logged");
};
const sessionId = "11111111-2222-3333-4444-555555555555";

function withTranscript(text: string): string {
  const projects = mkdtempSync(join(tmpdir(), "atlas-projects-"));
  const path = transcriptPath(projects, cwd, sessionId);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  return projects;
}

describe("transcriptPath", () => {
  test("names the folder after the cwd with / and . as -", () => {
    expect(transcriptPath("/p", "/a/b.c", "id")).toBe("/p/-a-b-c/id.jsonl");
  });
});

describe("lastLines", () => {
  test("gives every line of a short file", () => {
    const projects = withTranscript("one\ntwo\n");
    const path = transcriptPath(projects, cwd, sessionId);
    expect(lastLines(path, 8)).toEqual(["one", "two", ""]);
  });

  test("drops the cut first line of a long file", () => {
    const projects = withTranscript(`${"x".repeat(300 * 1024)}\nlast\n`);
    const path = transcriptPath(projects, cwd, sessionId);
    expect(lastLines(path, 300 * 1024 + 6)).toEqual(["last", ""]);
  });
});

describe("lastLines at a line boundary", () => {
  test("keeps the first line when the window starts a line", () => {
    const window = 256 * 1024;
    const kept = `keep${"z".repeat(window - 10)}`;
    const text = `cut\n${kept}\nlast\n`;
    const projects = withTranscript(text);
    const path = transcriptPath(projects, cwd, sessionId);
    expect(lastLines(path, Buffer.byteLength(text))).toEqual([
      kept,
      "last",
      "",
    ]);
  });
});

describe("createLimitReader", () => {
  const live = session({
    cwd,
    sessionId,
    startedAt: Date.parse("2026-10-24T08:00:00Z"),
  });

  test("reads none without a projects folder, a cwd or a session id", () => {
    const limitOf = createLimitReader(noLog);
    expect(limitOf(null, live)).toBeNull();
    expect(limitOf("/p", session({ sessionId }))).toBeNull();
    expect(limitOf("/p", session({ cwd }))).toBeNull();
  });

  test("finds none when the transcript does not exist", () => {
    const projects = mkdtempSync(join(tmpdir(), "atlas-projects-"));
    expect(createLimitReader(noLog)(projects, live)).toBeNull();
  });

  test("gives the limit a transcript ends in, hit after the process started", () => {
    const projects = withTranscript(
      limitLine("2026-10-24T08:55:00Z", "2026-10-25T18:00:00Z"),
    );
    expect(createLimitReader(noLog)(projects, live)).toMatchObject({
      kind: "weekly",
      at: "2026-10-24T08:55:00Z",
    });
    const restarted = {
      ...live,
      startedAt: Date.parse("2026-10-24T09:00:00Z"),
    };
    expect(createLimitReader(noLog)(projects, restarted)).toBeNull();
  });

  test("logs a transcript that exists but cannot be read, once, without its path", () => {
    const projects = mkdtempSync(join(tmpdir(), "atlas-projects-"));
    mkdirSync(transcriptPath(projects, cwd, sessionId), { recursive: true });
    const logged: string[] = [];
    const limitOf = createLimitReader((line) => logged.push(line));
    expect(limitOf(projects, live)).toBeNull();
    expect(limitOf(projects, live)).toBeNull();
    expect(logged).toEqual(["sessions: a transcript cannot be read (EISDIR)"]);
  });

  test("reads a transcript again after a read that failed", () => {
    const projects = withTranscript(
      limitLine("2026-10-24T08:55:00Z", "2026-10-25T18:00:00Z"),
    );
    const path = transcriptPath(projects, cwd, sessionId);
    const logged: string[] = [];
    const limitOf = createLimitReader((line) => logged.push(line));
    chmodSync(path, 0o000);
    try {
      expect(limitOf(projects, live)).toBeNull();
    } finally {
      chmodSync(path, 0o644);
    }
    expect(logged).toEqual(["sessions: a transcript cannot be read (EACCES)"]);
    expect(limitOf(projects, live)).toMatchObject({ kind: "weekly" });
  });

  test("reads no transcript for a session id that is not one file name", () => {
    const projects = mkdtempSync(join(tmpdir(), "atlas-projects-"));
    writeFileSync(
      join(projects, "escape.jsonl"),
      limitLine("2026-10-24T08:55:00Z", "2026-10-25T18:00:00Z"),
    );
    mkdirSync(dirname(transcriptPath(projects, cwd, "x")), { recursive: true });
    expect(
      createLimitReader(noLog)(projects, { ...live, sessionId: "../escape" }),
    ).toBeNull();
  });
});
