// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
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
  allAnswered: true,
  ...over,
});

const holding = () =>
  finding({
    holds: new Map([["depot", { note: NOTE, machines: ["laptop"] }]]),
  });

const remembered = (note: string | null, machines = note ? ["laptop"] : []) =>
  new Map<string, HerdrMemory>([["depot", { note, machines, applied: true }]]);

const events = (...args: Parameters<typeof HerdrWaitingPlan.changes>) =>
  HerdrWaitingPlan.changes(...args).flatMap((c) => (c.event ? [c.event] : []));

describe("HerdrWaitingPlan", () => {
  test("sets waiting with the fixed note when a hold begins, and remembers it", () => {
    const changes = HerdrWaitingPlan.changes([agent()], holding(), new Map());
    expect(changes).toEqual([
      {
        agentId: "depot",
        event: {
          type: "status-change",
          agentId: "depot",
          to: "waiting",
          text: NOTE,
        },
        memory: { note: NOTE, machines: ["laptop"], applied: true },
      },
    ]);
  });

  test("records nothing while the hold is unchanged, even after another source moved the agent", () => {
    const moved = agent({ status: "running", note: "Reported itself" });
    expect(events([moved], holding(), remembered(NOTE))).toEqual([]);
  });

  test("leaves a waiting, blocked or errored agent that another source set", () => {
    for (const other of [
      agent({ status: "waiting", note: "Waiting for approval in its session" }),
      agent({ status: "blocked", note: "Usage limit reached" }),
      agent({ status: "error", note: "Crashed" }),
    ])
      expect(events([other], holding(), new Map())).toEqual([]);
  });

  test("clears its own waiting when the hold ends: running when a terminal works, else idle", () => {
    const mine = agent({ status: "waiting", note: NOTE });
    expect(events([mine], finding(), remembered(NOTE))).toEqual([
      {
        type: "status-change",
        agentId: "depot",
        to: "idle",
        text: "Session idle",
      },
    ]);
    const working = finding({ working: new Set(["depot"]) });
    expect(events([mine], working, new Map())[0]).toMatchObject({
      to: "running",
    });
  });

  test("applies a hold a block kept out once the block ends, and only once", () => {
    const blocked = agent({ status: "blocked", note: "Usage limit reached" });
    const first = HerdrWaitingPlan.changes([blocked], holding(), new Map());
    expect(first[0]?.event).toBeNull();
    expect(first[0]?.memory.applied).toBe(false);
    const memory = new Map([["depot", first[0]!.memory]]);
    const freed = HerdrWaitingPlan.changes([agent()], holding(), memory);
    expect(freed[0]?.event).toMatchObject({ to: "waiting", text: NOTE });
    expect(freed[0]?.memory.applied).toBe(true);
  });

  test("never clears a waiting it did not set", () => {
    const other = agent({ status: "waiting", note: "Session waiting on you" });
    expect(events([other], finding(), remembered(NOTE))).toEqual([]);
  });

  test("keeps a hold while any machine that held it does not answer", () => {
    const mine = agent({ status: "waiting", note: NOTE });
    const twoMachines = remembered(NOTE, ["laptop", "desk"]);
    expect(HerdrWaitingPlan.changes([mine], finding(), twoMachines)).toEqual(
      [],
    );
  });

  test("after a restart, clears its own waiting only once every machine answered", () => {
    const mine = agent({ status: "waiting", note: NOTE });
    expect(
      HerdrWaitingPlan.changes(
        [mine],
        finding({ allAnswered: false }),
        new Map(),
      ),
    ).toEqual([]);
    expect(events([mine], finding(), new Map())).toHaveLength(1);
  });

  test("updates the note when the count changes", () => {
    const mine = agent({
      status: "waiting",
      note: "Waiting on you: 1 item in its To do list",
    });
    expect(events([mine], holding(), remembered(mine.note))).toEqual([
      { type: "status-change", agentId: "depot", to: "waiting", text: NOTE },
    ]);
  });

  test("remembers a new machine for an unchanged note without an event", () => {
    const both = finding({
      holds: new Map([["depot", { note: NOTE, machines: ["laptop", "desk"] }]]),
    });
    expect(HerdrWaitingPlan.changes([agent()], both, remembered(NOTE))).toEqual(
      [
        {
          agentId: "depot",
          event: null,
          memory: { note: NOTE, machines: ["laptop", "desk"], applied: true },
        },
      ],
    );
  });
});
