import { describe, expect, test } from "bun:test";
import type { Agent } from "@atlas/core";

import type { HerdrFinding } from "./herdr-holds";
import { HerdrWaitingPlan, type HerdrMemory } from "./herdr-waiting-plan";

const NOTE = "Waiting on you: 2 items in its To do list";

const agent = (over: Partial<Agent> = {}): Agent =>
  ({
    id: "depot",
    name: "Depot",
    host: "Laptop",
    status: "idle",
    note: "",
    ...over,
  }) as Agent;

const finding = (over: Partial<HerdrFinding> = {}): HerdrFinding => ({
  holds: new Map(),
  working: new Set(),
  reachable: new Set(["laptop"]),
  ...over,
});

const holding = () =>
  finding({ holds: new Map([["depot", { note: NOTE, machine: "laptop" }]]) });

const remembered = (note: string | null): Map<string, HerdrMemory> =>
  new Map([["depot", { note, machine: note ? "laptop" : null }]]);

describe("HerdrWaitingPlan", () => {
  test("sets waiting with the fixed note when a hold begins", () => {
    const plan = HerdrWaitingPlan.changes([agent()], holding(), new Map());
    expect(plan.events).toEqual([
      { type: "status-change", agentId: "depot", to: "waiting", text: NOTE },
    ]);
    expect(plan.memory.get("depot")?.note).toBe(NOTE);
  });

  test("records nothing while the hold is unchanged, even after another source moved the agent", () => {
    const plan = HerdrWaitingPlan.changes(
      [agent({ status: "running", note: "Reported itself" })],
      holding(),
      remembered(NOTE),
    );
    expect(plan.events).toEqual([]);
  });

  test("leaves a waiting, blocked or errored agent that another source set", () => {
    for (const other of [
      agent({ status: "waiting", note: "Waiting for approval in its session" }),
      agent({ status: "blocked", note: "Usage limit reached" }),
      agent({ status: "error", note: "Crashed" }),
    ])
      expect(
        HerdrWaitingPlan.changes([other], holding(), new Map()).events,
      ).toEqual([]);
  });

  test("clears its own waiting when the hold ends: running when a terminal works, else idle", () => {
    const mine = agent({ status: "waiting", note: NOTE });
    expect(
      HerdrWaitingPlan.changes([mine], finding(), remembered(NOTE)).events,
    ).toEqual([
      {
        type: "status-change",
        agentId: "depot",
        to: "idle",
        text: "Session idle",
      },
    ]);
    const working = finding({ working: new Set(["depot"]) });
    expect(
      HerdrWaitingPlan.changes([mine], working, new Map()).events[0],
    ).toMatchObject({
      to: "running",
    });
  });

  test("never clears a waiting it did not set", () => {
    const other = agent({ status: "waiting", note: "Session waiting on you" });
    expect(
      HerdrWaitingPlan.changes([other], finding(), remembered(NOTE)).events,
    ).toEqual([]);
  });

  test("keeps a hold while its machine does not answer", () => {
    const mine = agent({ status: "waiting", note: NOTE });
    const away = finding({ reachable: new Set() });
    const plan = HerdrWaitingPlan.changes([mine], away, remembered(NOTE));
    expect(plan.events).toEqual([]);
    expect(plan.memory.get("depot")?.note).toBe(NOTE);
  });

  test("updates the note when the count changes", () => {
    const mine = agent({
      status: "waiting",
      note: "Waiting on you: 1 item in its To do list",
    });
    const plan = HerdrWaitingPlan.changes(
      [mine],
      holding(),
      remembered(mine.note),
    );
    expect(plan.events).toEqual([
      { type: "status-change", agentId: "depot", to: "waiting", text: NOTE },
    ]);
  });
});
