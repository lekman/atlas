// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { PullRequestAccounts } from "./pull-request-accounts";
import type { GraphqlAsk } from "./pull-request-github";
import { PullRequestLookups } from "./pull-request-lookups";
import { node } from "./tests/pull-request-fixtures";

const owners = PullRequestAccounts.of([
  { login: "yard-reader", owners: ["halcyon-labs"] },
  { login: "second-reader", owners: ["kestrel-freight", "larchwood"] },
]);

/** An ask that finds `yard-api` in the owners given, and counts its calls. */
const github = (holders: string[], fail = false) => {
  const asked: (string | null)[] = [];
  const ask: GraphqlAsk = async (query, login) => {
    asked.push(login);
    if (fail) throw new Error("GitHub did not answer");
    const answer: Record<string, unknown> = {};
    for (const match of query.matchAll(/(r\d+): repository\(owner: "([^"]+)"/g))
      answer[match[1]!] = holders.includes(match[2]!)
        ? {
            nameWithOwner: `${match[2]}/yard-api`,
            pullRequest: query.includes("number: 99") ? null : node,
          }
        : null;
    return answer;
  };
  return { ask, asked };
};

const lookups = (ask: GraphqlAsk, now = () => new Date(0)) =>
  new PullRequestLookups({ owners: () => owners, ask, now });

describe("PullRequestLookups", () => {
  it("reads a bare name in every known owner, one query per account", async () => {
    const { ask, asked } = github(["halcyon-labs"]);
    const answer = await lookups(ask).lookup("yard-api#12");
    expect(answer.found && answer.card.repository).toBe(
      "halcyon-labs/yard-api",
    );
    expect(asked.sort()).toEqual(["second-reader", "yard-reader"]);
  });

  it("leaves a name two owners hold, or none does, as plain text", async () => {
    const two = lookups(github(["halcyon-labs", "larchwood"]).ask);
    expect(await two.lookup("yard-api#12")).toEqual({
      found: false,
      reason: "ambiguous",
    });
    const none = lookups(github([]).ask);
    expect(await none.lookup("yard-api#12")).toEqual({
      found: false,
      reason: "unknown",
    });
    expect(await none.lookup("not a reference")).toEqual({
      found: false,
      reason: "unknown",
    });
  });

  it("reads a full reference with its owner's account, and an issue as none", async () => {
    const { ask, asked } = github(["meridian"]);
    const found = await lookups(ask).lookup("meridian/yard-api#12");
    expect(found.found).toBe(true);
    expect(asked).toEqual([null]);
    expect(await lookups(ask).lookup("meridian/yard-api#99")).toEqual({
      found: false,
      reason: "not a pull request",
    });
  });

  it("reads a full reference with the account that holds its owner", async () => {
    const { ask, asked } = github(["halcyon-labs"]);
    const found = await lookups(ask).lookup("halcyon-labs/yard-api#12");
    expect(found.found).toBe(true);
    expect(asked).toEqual(["yard-reader"]);
  });

  it("reads every owner past the thirtieth, in more than one query", async () => {
    const many = Array.from({ length: 31 }, (_, i) => `owner-${i}`);
    const { ask, asked } = github(["owner-0", "owner-30"]);
    const wide = new PullRequestLookups({
      owners: () => PullRequestAccounts.of([{ login: "wide", owners: many }]),
      ask,
      now: () => new Date(0),
    });
    expect(await wide.lookup("yard-api#12")).toEqual({
      found: false,
      reason: "ambiguous",
    });
    expect(asked).toEqual(["wide", "wide"]);
  });

  it("keeps a slow failure for ten seconds from when it failed", async () => {
    let time = 0;
    let calls = 0;
    const slow = new PullRequestLookups({
      owners: () => owners,
      ask: async () => {
        calls += 1;
        time += 20_000;
        throw new Error("GitHub did not answer");
      },
      now: () => new Date(time),
    });
    await slow.lookup("halcyon-labs/yard-api#12");
    time += 5_000;
    await slow.lookup("halcyon-labs/yard-api#12");
    expect(calls).toBe(1);
  });

  it("never lets a late failure replace a newer answer", async () => {
    let time = 0;
    let release: (value: unknown) => void = () => undefined;
    let calls = 0;
    const racing = new PullRequestLookups({
      owners: () => owners,
      ask: async (query, login) => {
        calls += 1;
        if (calls === 1) {
          await new Promise((resolve) => {
            release = resolve;
          });
          throw new Error("GitHub did not answer");
        }
        return github(["halcyon-labs"]).ask(query, login);
      },
      now: () => new Date(time),
    });
    const late = racing.lookup("halcyon-labs/yard-api#12");
    time = 61_000;
    expect((await racing.lookup("halcyon-labs/yard-api#12")).found).toBe(true);
    release(null);
    expect((await late).found).toBe(false);
    expect((await racing.lookup("halcyon-labs/yard-api#12")).found).toBe(true);
    expect(calls).toBe(2);
  });

  it("keeps an answer for a minute, and a failure for ten seconds", async () => {
    let time = 0;
    const now = () => new Date(time);
    const working = github(["halcyon-labs"]);
    const kept = lookups(working.ask, now);
    await kept.lookup("Halcyon-Labs/yard-api#12");
    time = 59_000;
    await kept.lookup("halcyon-labs/yard-api#12");
    expect(working.asked).toHaveLength(1);
    time = 61_000;
    await kept.lookup("halcyon-labs/yard-api#12");
    expect(working.asked).toHaveLength(2);

    time = 0;
    const failing = github([], true);
    const down = lookups(failing.ask, now);
    expect(await down.lookup("halcyon-labs/yard-api#12")).toEqual({
      found: false,
      reason: "unreachable",
    });
    time = 11_000;
    await down.lookup("halcyon-labs/yard-api#12");
    expect(failing.asked).toHaveLength(2);
  });
});
