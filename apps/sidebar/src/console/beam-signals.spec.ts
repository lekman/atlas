import { describe, expect, it } from "bun:test";

import { BeamSignals } from "./beam-signals";
import { agent } from "./tests/agents";

const offline = (since: string) =>
  agent("depot-planner", { session: { state: "offline", since } });
const live = (startedAt: string) =>
  agent("depot-planner", {
    session: { state: "idle", since: startedAt, activity: { startedAt } },
  });

describe("BeamSignals", () => {
  it("finds the asking agent by id, name, or id without session-", () => {
    const docked = agent("session-depot-planner", { name: "Depot planner" });
    expect(BeamSignals.askingAgent("depot-planner", [docked])).toBe(docked);
    expect(BeamSignals.askingAgent("Depot Planner", [docked])).toBe(docked);
    expect(BeamSignals.askingAgent("yard-crane", [docked])).toBeNull();
    expect(BeamSignals.askingAgent(undefined, [docked])).toBeNull();
  });

  it("picks the agent of the ask's own client when two clients have one of that name", () => {
    const ended = {
      ...offline("2026-11-30T10:00:00Z"),
      id: "halcyon-planner",
      customer: "halcyon",
    };
    const busy = {
      ...live("2026-11-30T08:00:00Z"),
      name: "Depot Planner",
      customer: "kestrel",
    };
    expect(
      BeamSignals.askingAgent("depot-planner", [ended, busy], "kestrel"),
    ).toBe(busy);
    // Neither in the ask's client, or no client: too unsure to name one.
    expect(
      BeamSignals.askingAgent("depot-planner", [ended, busy], "meridian"),
    ).toBeNull();
    expect(BeamSignals.askingAgent("depot-planner", [ended, busy])).toBeNull();
  });
});
