import { describe, expect, test } from "bun:test";

import { openDatabase } from "./database";
import { createReaderState, report } from "./github-reader-state";
import * as schema from "./schema";

describe("createReaderState", () => {
  test("starts with no registry and no cursor on a new database", () => {
    const state = createReaderState({
      directory: "/nowhere",
      database: openDatabase(":memory:"),
    });
    expect(state.registryError).toBe("registry.json has not been read yet");
    expect(state.cursor).toBeUndefined();
    expect(state.keptKeys).toBe(5000);
    expect(state.sweepOpenAlerts).toBe(false);
  });

  test("starts from the cursor an earlier run stored", () => {
    const database = openDatabase(":memory:");
    database
      .insert(schema.githubCursor)
      .values({ id: 1, inode: "42", offset: 10, lastKey: null })
      .run();
    const state = createReaderState({ directory: "/nowhere", database });
    expect(state.cursor).toEqual({ inode: "42", offset: 10 });
  });
});

describe("report", () => {
  test("logs a problem once, until it changes or clears", () => {
    const logged: string[] = [];
    const state = createReaderState({
      directory: "/nowhere",
      database: openDatabase(":memory:"),
      log: (line) => logged.push(line),
    });
    report(state, "registry", "registry.json is missing");
    report(state, "registry", "registry.json is missing");
    report(state, "events", "events.jsonl could not be opened (EACCES)");
    report(state, "registry", undefined);
    report(state, "registry", "registry.json is missing");
    expect(logged).toEqual([
      "GitHub registry: registry.json is missing",
      "GitHub events: events.jsonl could not be opened (EACCES)",
      "GitHub registry: registry.json is missing",
    ]);
  });
});
