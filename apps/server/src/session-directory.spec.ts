import { describe, expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { processIsAlive, readSessionDirectory } from "./session-directory";
import { sessionFile } from "./tests/session-fixtures";

describe("processIsAlive", () => {
  test("is true for this process and false for an id that cannot be one", () => {
    expect(processIsAlive(process.pid)).toBe(true);
    expect(processIsAlive(0)).toBe(false);
    expect(processIsAlive(-4)).toBe(false);
    expect(processIsAlive(1.5)).toBe(false);
  });
});

describe("readSessionDirectory", () => {
  test("reports a folder it cannot read", () => {
    const read = readSessionDirectory(
      join(tmpdir(), "atlas-no-such"),
      () => true,
    );
    expect(read).toEqual({
      files: 0,
      parsed: 0,
      live: [],
      error: "the sessions folder cannot be read",
    });
  });

  test("counts session files, parses them, and keeps the live ones", () => {
    const directory = mkdtempSync(join(tmpdir(), "atlas-directory-"));
    writeFileSync(
      join(directory, "11.json"),
      sessionFile(11, "Schema", "busy"),
    );
    writeFileSync(
      join(directory, "12.json"),
      sessionFile(12, "Portal", "idle"),
    );
    writeFileSync(join(directory, "13.json"), '{"status":"bu');
    writeFileSync(join(directory, "notes.txt"), "not a session");
    const read = readSessionDirectory(directory, (pid) => pid === 11);
    expect(read.files).toBe(3);
    expect(read.parsed).toBe(2);
    expect(read.live.map((each) => each.pid)).toEqual([11]);
    expect(read.error).toBeNull();
  });

  test("reports files of which none has the expected shape", () => {
    const directory = mkdtempSync(join(tmpdir(), "atlas-directory-"));
    writeFileSync(join(directory, "11.json"), '{"state":"new"}');
    expect(readSessionDirectory(directory, () => true).error).toContain(
      "no session file has the expected shape",
    );
  });
});
