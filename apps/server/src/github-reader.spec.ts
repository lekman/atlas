import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  matchingData,
  matchingItems,
  registryItem,
} from "../tests/fixtures/github";
import { eventLine, registryText } from "../tests/fixtures/github-reader";
import { createGithubReader, type GithubReader } from "./github-reader";
import { openDatabase, seedDataset } from "./index";

let directory: string;
let reader: GithubReader;
let logged: string[];

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "atlas-github-reader-"));
  const database = openDatabase(":memory:");
  seedDataset(database, matchingData);
  logged = [];
  reader = createGithubReader({
    directory,
    database,
    log: (line) => logged.push(line),
    now: () => new Date("2026-10-24T10:00:30.000Z"),
  });
  reader.connect({ dataset: () => matchingData, record: () => undefined });
});

afterEach(() => {
  reader.stop();
  rmSync(directory, { recursive: true, force: true });
});

describe("createGithubReader", () => {
  test("tells listeners when a poll changed what it knows, until they stop", () => {
    let calls = 0;
    const stop = reader.subscribe(() => {
      calls += 1;
    });
    writeFileSync(
      join(directory, "registry.json"),
      registryText([registryItem()]),
    );
    reader.poll();
    reader.poll();
    writeFileSync(
      join(directory, "events.jsonl"),
      eventLine("issue_closed", 7),
    );
    stop();
    reader.poll();
    expect(calls).toBe(1);
  });

  test("calls every listener when one throws, and logs it", () => {
    let calls = 0;
    reader.subscribe(() => {
      throw new TypeError("listener");
    });
    reader.subscribe(() => {
      calls += 1;
    });
    writeFileSync(
      join(directory, "registry.json"),
      registryText([registryItem()]),
    );
    expect(() => reader.poll()).not.toThrow();
    expect(calls).toBe(1);
    expect(logged).toContain("GitHub reader: a listener failed (TypeError)");
  });

  test("S7: a merge outlives its read key across a restart", () => {
    const path = join(directory, "restart.db");
    writeFileSync(
      join(directory, "events.jsonl"),
      eventLine("merged", 20) + eventLine("merged", 21),
    );
    function read() {
      const database = openDatabase(path);
      const source = createGithubReader({
        directory,
        database,
        keptKeys: 1,
        log: () => undefined,
      });
      try {
        source.connect({
          dataset: () => matchingData,
          record: () => undefined,
        });
        source.poll();
        return source
          .overlay(matchingData)
          .items.find((item) => item.id === matchingItems.pull.id)?.development
          ?.pullRequest?.state;
      } finally {
        source.stop();
        database.$client.close();
      }
    }
    expect(read()).toBe("merged");
    expect(read()).toBe("merged");
  });

  test("overlays real tracking on a matched item", () => {
    writeFileSync(
      join(directory, "registry.json"),
      registryText([registryItem()]),
    );
    reader.poll();
    const item = reader
      .overlay(matchingData)
      .items.find((one) => one.id === matchingItems.issue.id);
    expect(item?.development?.issue?.state).toBe("open");
    expect(reader.health(matchingData)).toMatchObject({ ok: true, matched: 1 });
  });

  test("logs a poll that fails, and tries again on the next one", () => {
    writeFileSync(
      join(directory, "registry.json"),
      registryText([registryItem()]),
    );
    reader.connect({
      dataset: () => {
        throw new TypeError("no dataset");
      },
      record: () => undefined,
    });
    reader.poll();
    expect(logged).toContain(
      "GitHub reader failed (TypeError); trying again on the next poll",
    );
  });

  test("starts and stops its timer and watcher more than once", () => {
    reader.start();
    reader.start();
    reader.stop();
    reader.stop();
    expect(logged).toEqual([]);
  });
});
