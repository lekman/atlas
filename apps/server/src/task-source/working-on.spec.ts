// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json

import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { WorkingOn } from "./working-on";

const base = sampleDataset;
const fromSource = new Set(["kestrel"]);
const itemClient = new Map([
  ["webhooks", "kestrel"],
  ["rate-limits", "kestrel"],
  ["cut-over", "halcyon"],
  ["database-tests", "halcyon"],
]);

describe("WorkingOn", () => {
  test("claims go to the agent they name, once each, in claim order", () => {
    const count = { dangling: 0 };
    const work = WorkingOn.claims(
      base.agents,
      [
        { itemId: "rate-limits", claimedBy: "Tracking" },
        { itemId: "webhooks", claimedBy: "tracking" },
        { itemId: "rate-limits", claimedBy: "tracking" },
        { itemId: "webhooks", claimedBy: "night-shift" },
        { itemId: "gone", claimedBy: "tracking" },
      ],
      itemClient,
      fromSource,
      count,
    );
    expect(work.claimed.get("tracking")).toEqual(["rate-limits", "webhooks"]);
    expect(work.unknownClaims).toEqual([
      { claimedBy: "night-shift", clientId: "kestrel" },
    ]);
    expect(count.dangling).toBe(1);
  });

  test("the source's list comes first, then SQLite's entries for clients it does not cover", () => {
    const count = { dangling: 0 };
    const agents = WorkingOn.agents(
      base,
      new Map([["schema", ["webhooks"]]]),
      itemClient,
      fromSource,
      count,
    );
    expect(agents.find((a) => a.id === "schema")?.workingOn).toEqual([
      "webhooks",
      "cut-over",
      "database-tests",
    ]);
    // Tracking's SQLite entries are Kestrel's, which the source now covers.
    expect(agents.find((a) => a.id === "tracking")?.workingOn).toEqual([]);
  });

  test("an agent whose list did not change is the same object", () => {
    const count = { dangling: 0 };
    const agents = WorkingOn.agents(
      base,
      new Map(),
      itemClient,
      fromSource,
      count,
    );
    const release = base.agents.find((a) => a.id === "release");
    expect(agents.find((a) => a.id === "release")).toBe(release!);
  });
});
