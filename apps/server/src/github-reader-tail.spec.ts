import { afterEach, describe, expect, test } from "bun:test";
import { appendFileSync, renameSync } from "node:fs";
import { join } from "node:path";

import { matchingData } from "../tests/fixtures/github";
import {
  eventLine,
  type ReaderHarness,
  readerHarness,
} from "../tests/fixtures/github-reader";
import { closeFile } from "./github-reader-files";
import { drain, readEvents } from "./github-reader-tail";

let harness: ReaderHarness;
afterEach(() => {
  closeFile(harness.state);
  harness.remove();
});

const signals = () =>
  harness.recorded.filter((event) => event.type === "signal").length;

describe("readEvents", () => {
  test("reads nothing until the reader is connected", () => {
    harness = readerHarness();
    harness.state.connection = undefined;
    harness.write("events.jsonl", eventLine("merged", 20));
    expect(readEvents(harness.state)).toBe(false);
    expect(harness.state.cursor).toBeUndefined();
  });

  test("reads whole lines, and says when a merge changed what it knows", () => {
    harness = readerHarness();
    harness.write("events.jsonl", eventLine("ci_failed", 20));
    expect(readEvents(harness.state)).toBe(false);
    appendFileSync(
      join(harness.state.directory, "events.jsonl"),
      eventLine("merged", 20),
    );
    expect(readEvents(harness.state)).toBe(true);
    expect(signals()).toBe(2);
  });

  test("S9: resumes through every rotation during downtime", () => {
    harness = readerHarness();
    const { state, write } = harness;
    const path = join(state.directory, "events.jsonl");
    write("events.jsonl", eventLine("merged", 31));
    readEvents(state);
    closeFile(state);
    renameSync(path, join(state.directory, "events.20261024T100100Z.jsonl"));
    write("events.jsonl", eventLine("merged", 32));
    renameSync(path, join(state.directory, "events.20261024T100200Z.jsonl"));
    write("events.jsonl", eventLine("merged", 33));
    readEvents(state);
    readEvents(state);
    expect(signals()).toBe(3);
  });

  test("leaves a partial last line for the next read", () => {
    harness = readerHarness();
    const text = eventLine("merged", 20);
    harness.write("events.jsonl", text.slice(0, 20));
    readEvents(harness.state);
    expect(signals()).toBe(0);
    appendFileSync(
      join(harness.state.directory, "events.jsonl"),
      text.slice(20),
    );
    readEvents(harness.state);
    expect(signals()).toBe(1);
  });

  test("finishes a rotated file, then reads the new one from the start", () => {
    harness = readerHarness();
    const path = join(harness.state.directory, "events.jsonl");
    harness.write("events.jsonl", eventLine("ci_failed", 20));
    readEvents(harness.state);
    appendFileSync(path, eventLine("approved", 20));
    renameSync(
      path,
      join(harness.state.directory, "events.20261024T100000Z.jsonl"),
    );
    harness.write("events.jsonl", eventLine("merged", 20));
    readEvents(harness.state);
    expect(signals()).toBe(3);
    expect(harness.state.cursor?.offset).toBe(eventLine("merged", 20).length);
  });
});

describe("drain", () => {
  test("reads nothing with no file open", () => {
    harness = readerHarness();
    expect(drain(harness.state, matchingData)).toBe(false);
  });
});
