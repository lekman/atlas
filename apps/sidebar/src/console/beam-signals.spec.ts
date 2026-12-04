import { describe, expect, it } from "bun:test";
import type { WaitingItem } from "@atlas/ui/sidebar";

import type { BeamRow } from "./beam-rows";
import { BeamSignals } from "./beam-signals";
import { agent } from "./tests/agents";

const ASKED = "2026-11-30T09:00:00Z";

const row = (more: Partial<WaitingItem> = {}): BeamRow => ({
  client: "kestrel",
  item: {
    kind: "atlas",
    id: "q-yard",
    ask: "Which queue do the yard alerts move to first?",
    worker: "depot-planner",
    since: ASKED,
    ...more,
  },
});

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
    expect(BeamSignals.over(row(), [ended, busy])).toBeNull();
    // Neither in the ask's client, or no client: too unsure to call it over.
    expect(
      BeamSignals.askingAgent("depot-planner", [ended, busy], "meridian"),
    ).toBeNull();
    expect(BeamSignals.askingAgent("depot-planner", [ended, busy])).toBeNull();
  });

  it("calls a question over once its session went offline after it asked", () => {
    expect(BeamSignals.over(row(), [offline("2026-11-30T10:00:00Z")])).toBe(
      "session-ended",
    );
  });

  it("keeps a question asked after the session was last seen offline, as from another machine", () => {
    expect(
      BeamSignals.over(row(), [offline("2026-11-29T10:00:00Z")]),
    ).toBeNull();
  });

  it("calls a question over once a new session started after it asked", () => {
    expect(BeamSignals.over(row(), [live("2026-11-30T11:00:00Z")])).toBe(
      "session-restarted",
    );
    expect(BeamSignals.over(row(), [live("2026-11-30T08:00:00Z")])).toBeNull();
  });

  it("never calls over what it cannot prove: no session, no time, or not an Atlas question", () => {
    const ended = [offline("2026-11-30T10:00:00Z")];
    expect(BeamSignals.over(row(), [agent("depot-planner")])).toBeNull();
    expect(BeamSignals.over(row(), [])).toBeNull();
    expect(BeamSignals.over(row({ since: undefined }), ended)).toBeNull();
    expect(BeamSignals.over(row({ kind: "herdr" }), ended)).toBeNull();
    expect(BeamSignals.over(row({ kind: "task" }), ended)).toBeNull();
  });

  it("keeps the asks not over, and every ask while the agents are unknown", () => {
    const rows = [row(), row({ id: "q-other", worker: "yard-crane" })];
    const ended = [offline("2026-11-30T10:00:00Z")];
    expect(BeamSignals.open(rows, ended)?.map((r) => r.item.id)).toEqual([
      "q-other",
    ]);
    expect(BeamSignals.open(rows, null)).toEqual(rows);
    expect(BeamSignals.open(null, ended)).toBeNull();
  });
});
