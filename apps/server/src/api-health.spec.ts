import { sampleDataset } from "@atlas/fixtures";
import { describe, expect, test } from "bun:test";

import { health } from "./api-health";
import { noGithubSource } from "./github-reader";
import { noSessionSource } from "./session-source";
import { noTaskSource, type TaskCache } from "./task-cache";
import type { MergedDataset } from "./task-source";

const base = {
  version: "0.0.0-test",
  fakeDevelopment: false,
  read: () => sampleDataset,
  merged: () => undefined,
};

describe("health", () => {
  test("without sources it says ok with its version and empty counts", () => {
    expect(health(base)).toEqual({
      status: "ok",
      version: "0.0.0-test",
      github: noGithubSource,
      sessions: noSessionSource,
      herdr: { enabled: false },
      tasks: {
        ...noTaskSource,
        dangling: 0,
        ambiguousClaims: 0,
        unknownClaimers: 0,
      },
      backup: { enabled: false },
    });
  });

  test("names the build and fake development tracking", () => {
    const answer = health({ ...base, build: "abc", fakeDevelopment: true });
    expect(answer.build).toBe("abc");
    expect(answer.development).toBe("fake");
  });

  test("with a task source it adds the merge's counts", () => {
    const tasks = {
      health: () => ({ ...noTaskSource, source: "postgres", items: 4 }),
    } as unknown as TaskCache;
    const merged = () =>
      ({
        dangling: 1,
        ambiguousClaims: 2,
        unknownClaimers: { count: 3 },
      }) as unknown as MergedDataset;
    expect(health({ ...base, tasks, merged }).tasks).toEqual({
      ...noTaskSource,
      source: "postgres",
      items: 4,
      dangling: 1,
      ambiguousClaims: 2,
      unknownClaimers: 3,
    });
  });
});
