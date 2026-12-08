import { describe, expect, test } from "bun:test";

import { repository } from "../tests/fixtures/github";
import { openDatabase } from "./database";
import {
  factsOf,
  finishedEvents,
  loadMemory,
  remember,
} from "./github-reader-memory";
import * as schema from "./schema";

const row = (event: string, number: number) => ({
  event,
  repository,
  number,
  client: "ashgrove",
});

describe("remember", () => {
  test("keeps a merge, a closed pull request and a closed issue apart", () => {
    const memory = loadMemory(openDatabase(":memory:"));
    remember(memory, row("merged", 20));
    remember(memory, row("closed", 21));
    remember(memory, row("issue_closed", 7));
    remember(memory, row("opened", 22));
    expect([...memory.merged.keys()]).toEqual([`${repository}#20`]);
    expect([...memory.closedPullRequests.keys()]).toEqual([`${repository}#21`]);
    expect([...memory.closedIssues.keys()]).toEqual([`${repository}#7`]);
  });

  test("names the events that finish an item", () => {
    expect([...finishedEvents]).toEqual(["merged", "closed", "issue_closed"]);
  });
});

describe("loadMemory", () => {
  test("reads the finished items and pull requests earlier runs stored", () => {
    const database = openDatabase(":memory:");
    database
      .insert(schema.githubEvents)
      .values([
        {
          key: "a",
          kind: "pr",
          at: "2026-10-24T10:00:00Z",
          applied: true,
          ...row("merged", 20),
        },
        {
          key: "b",
          kind: "pr",
          at: "2026-10-24T10:00:00Z",
          applied: false,
          ...row("opened", 21),
        },
      ])
      .run();
    database
      .insert(schema.githubPullRequests)
      .values({
        repository,
        number: 20,
        closes: [7],
        ci: "SUCCESS",
        seenAt: "2026-10-24T10:00:00Z",
      })
      .run();
    const memory = loadMemory(database);
    expect(memory.merged.size).toBe(1);
    expect(memory.closedPullRequests.size).toBe(0);
    expect(memory.pullRequests.get(`${repository}#20`)).toEqual({
      closes: [7],
      ci: "SUCCESS",
    });
  });
});

describe("factsOf", () => {
  test("has no registry items before a registry is read", () => {
    const memory = loadMemory(openDatabase(":memory:"));
    expect(factsOf(memory, undefined).registry).toEqual([]);
    expect(factsOf(memory, undefined).merged).toBe(memory.merged);
  });
});
