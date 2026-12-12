import { describe, expect, it } from "bun:test";

import { pullRequestRoute } from "./api-pull-requests";
import { PullRequestAccounts } from "./pull-request-accounts";
import { PullRequestLookups } from "./pull-request-lookups";

const url = (reference: string) =>
  new URL(
    `http://atlas.test/api/pull-requests?reference=${encodeURIComponent(reference)}`,
  );

describe("pullRequestRoute", () => {
  it("refuses what is not one reference", async () => {
    expect((await pullRequestRoute(undefined, url("hello"))).status).toBe(400);
    expect(
      (await pullRequestRoute(undefined, url(`${"a".repeat(200)}#1`))).status,
    ).toBe(400);
  });

  it("leaves every reference plain without lookups", async () => {
    const answer = await pullRequestRoute(undefined, url("yard#4"));
    expect(await answer.json()).toEqual({
      found: false,
      reason: "unreachable",
    });
  });

  it("answers with the lookup's answer", async () => {
    const lookups = new PullRequestLookups({
      owners: () => PullRequestAccounts.of([]),
      ask: async () => ({}),
      now: () => new Date(0),
    });
    const answer = await pullRequestRoute(lookups, url("yard#4"));
    expect(answer.status).toBe(200);
    expect(await answer.json()).toEqual({ found: false, reason: "unknown" });
  });
});
