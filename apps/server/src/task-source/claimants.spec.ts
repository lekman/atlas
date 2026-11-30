import type { Agent } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";
import { describe, expect, test } from "bun:test";

import { Claimants, claimantOf, summariseUnknownClaims } from "./claimants";

const template = sampleDataset.agents[0] as Agent;
const agent = (id: string, name: string): Agent => ({ ...template, id, name });

describe("Claimants", () => {
  const agents = [
    agent("tracking", "Tracking"),
    agent("policy-writer", "Policy Writer"),
    agent("scribe-a", "Scribe"),
    agent("scribe-b", "Scribe"),
  ];

  test("matches an id or a name without regard to case or spaces", () => {
    expect(Claimants.of(agents, " TRACKING ")).toEqual({
      agentId: "tracking",
      ambiguous: false,
    });
    expect(claimantOf(agents, "policy writer")).toEqual({
      agentId: "policy-writer",
      ambiguous: false,
    });
  });

  test("two agents with one name name nobody", () => {
    expect(Claimants.of(agents, "scribe")).toEqual({ ambiguous: true });
    expect(Claimants.of(agents, "  ")).toEqual({ ambiguous: false });
  });

  test("summarises unknown claims with distinct, sorted names", () => {
    expect(
      summariseUnknownClaims([
        { claimedBy: "night-shift", clientId: "kestrel" },
        { claimedBy: "courier", clientId: "kestrel" },
        { claimedBy: "night-shift", clientId: "halcyon" },
      ]),
    ).toEqual({ count: 3, names: ["courier", "night-shift"] });
  });
});
