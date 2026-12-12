import { describe, expect, it } from "bun:test";

import { PullRequestLookup } from "./card";

const card = {
  repository: "halcyon-labs/yard-api",
  number: 12,
  url: "https://github.com/halcyon-labs/yard-api/pull/12",
  title: "Count the yard by hand once a night",
  state: "open",
  author: "yard-bot",
  reviewers: [{ name: "night-shift", verdict: "requested" }],
  checks: "failure",
  failedChecks: ["Quality Gate"],
  fetchedAt: "2026-12-12T14:00:00.000Z",
};

describe("PullRequestLookup", () => {
  it("reads a card and a miss", () => {
    expect(PullRequestLookup.parse({ found: true, card }).found).toBe(true);
    expect(
      PullRequestLookup.parse({ found: false, reason: "ambiguous" }),
    ).toEqual({ found: false, reason: "ambiguous" });
  });

  it("refuses a card that links away from GitHub", () => {
    const away = { ...card, url: "https://example.com/pull/12" };
    expect(
      PullRequestLookup.safeParse({ found: true, card: away }).success,
    ).toBe(false);
  });
});
