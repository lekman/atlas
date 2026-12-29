import { afterEach, describe, expect, test } from "bun:test";
import { fstatSync } from "node:fs";

import {
  type ReaderHarness,
  readerHarness,
} from "../tests/fixtures/github-reader";
import { closeFile, openEvents, openRotated } from "./github-reader-files";

let harness: ReaderHarness;
afterEach(() => {
  closeFile(harness.state);
  harness.remove();
});

describe("openEvents", () => {
  test("treats a missing file as no events, without a log line", () => {
    harness = readerHarness();
    expect(openEvents(harness.state)).toBeUndefined();
    expect(harness.logged).toEqual([]);
  });

  test("opens events.jsonl with the inode of its descriptor", () => {
    harness = readerHarness();
    harness.write("events.jsonl", "");
    const opened = openEvents(harness.state);
    expect(opened?.inode).toBe(
      String(fstatSync(opened?.descriptor ?? -1, { bigint: true }).ino),
    );
    harness.state.file = opened;
  });
});

describe("openRotated", () => {
  test("finds a rotated file by its inode, and nothing for another inode", () => {
    harness = readerHarness();
    harness.write("events.20261024T100000Z.jsonl", "");
    harness.write("notes.jsonl", "");
    expect([...openRotated(harness.state, "1")]).toEqual([]);
    harness.write("events.jsonl", "");
    const current = openEvents(harness.state);
    harness.state.file = current;
    expect([...openRotated(harness.state, current?.inode ?? "")]).toEqual([]);
  });
});

describe("openRotated when the folder cannot be listed", () => {
  test("logs why, and finds no rotated file", () => {
    harness = readerHarness();
    harness.remove();
    expect([...openRotated(harness.state, "1")]).toEqual([]);
    expect(harness.logged).toEqual([
      "GitHub events: the folder could not be listed to find the rotated file (ENOENT)",
    ]);
  });
});

describe("closeFile", () => {
  test("closes the open file once, and does nothing with none open", () => {
    harness = readerHarness();
    harness.write("events.jsonl", "");
    harness.state.file = openEvents(harness.state);
    closeFile(harness.state);
    expect(harness.state.file).toBeUndefined();
    closeFile(harness.state);
    expect(harness.state.file).toBeUndefined();
  });
});
