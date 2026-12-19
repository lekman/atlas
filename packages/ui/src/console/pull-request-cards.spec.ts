// biome-ignore-all lint/style/useThrowOnlyError: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { PullRequestFinders } from "./pull-request-cards";

const card = {
  repository: "halcyon-labs/yard-api",
  number: 12,
  url: "https://github.com/halcyon-labs/yard-api/pull/12",
  title: "Count the yard by hand once a night",
  state: "open",
  author: "yard-bot",
  reviewers: [],
  checks: "success",
  failedChecks: [],
  fetchedAt: "2026-12-12T14:00:00.000Z",
};

describe("PullRequestFinders", () => {
  it("asks once a minute for one reference, however it is spelt", async () => {
    let time = 0;
    const asked: string[] = [];
    const find = PullRequestFinders.cached(
      async (reference) => {
        asked.push(reference);
        return { found: true, card };
      },
      () => time,
    );
    expect((await find("halcyon-labs/yard-api#12")).found).toBe(true);
    await find(" Halcyon-Labs/Yard-API#12 ");
    expect(asked).toEqual(["halcyon-labs/yard-api#12"]);
    time = 61_000;
    await find("halcyon-labs/yard-api#12");
    expect(asked).toHaveLength(2);
  });

  it("reads a failure or an odd answer as unreachable, and asks again soon", async () => {
    let time = 0;
    let calls = 0;
    const find = PullRequestFinders.cached(
      async () => {
        calls += 1;
        if (calls === 1) throw { code: "server_not_connected" };
        return { found: true, card: { ...card, url: "x" } };
      },
      () => time,
    );
    expect(await find("yard#4")).toEqual({
      found: false,
      reason: "unreachable",
    });
    time = 11_000;
    expect(await find("yard#4")).toEqual({
      found: false,
      reason: "unreachable",
    });
    expect(calls).toBe(2);
  });

  it("answers text that is not a reference without asking", async () => {
    let calls = 0;
    const find = PullRequestFinders.cached(async () => {
      calls += 1;
      return {};
    });
    expect(await find("hello")).toEqual({ found: false, reason: "unknown" });
    expect(calls).toBe(0);
  });
});
