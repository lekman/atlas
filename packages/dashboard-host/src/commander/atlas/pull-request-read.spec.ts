import { describe, expect, test } from "bun:test";

import { PullRequestRead } from "./pull-request-read";

describe("PullRequestRead", () => {
  test("asks the Atlas server for the reference's card", async () => {
    const paths: string[] = [];
    const atlas = {
      get: async (path: string) => {
        paths.push(path);
        return { found: false, reason: "unknown" };
      },
    };
    expect(
      await PullRequestRead.read(atlas, { reference: " halcyon-labs/yard#4 " }),
    ).toEqual({ found: false, reason: "unknown" });
    expect(paths).toEqual([
      "/api/pull-requests?reference=halcyon-labs%2Fyard%234",
    ]);
  });

  test("refuses an empty or a long reference", () => {
    const atlas = { get: async () => ({}) };
    expect(() => PullRequestRead.read(atlas, {})).toThrow("reference must be");
    expect(() =>
      PullRequestRead.read(atlas, { reference: "a".repeat(201) }),
    ).toThrow("reference must be");
  });
});
