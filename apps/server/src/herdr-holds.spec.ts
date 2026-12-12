import { describe, expect, test } from "bun:test";
import type { Agent } from "@atlas/core";

import { HerdrHolds, type HerdrListed } from "./herdr-holds";

const agent = (over: Partial<Agent> = {}): Agent =>
  ({
    id: "depot",
    name: "Depot",
    clientId: "halcyon",
    host: "Laptop",
    status: "idle",
    note: "",
    ...over,
  }) as Agent;

const terminal = (over: Partial<HerdrListed> = {}): HerdrListed => ({
  address: "laptop/t2",
  machine: "laptop",
  space: "Depot",
  folder: "depot",
  tab: "Depot",
  agent: "claude-code",
  status: "done",
  lastSaid: {
    text: "Done.\n\n**To do**\n1. Approve the queue.\n2. Restart it.",
  },
  ...over,
});

const answer = (terminals: unknown[], machines: unknown[] = []) => ({
  structuredContent: { local: "server", machines, terminals },
});

describe("HerdrHolds", () => {
  test("writes a fixed note with a count, never the items", () => {
    expect(HerdrHolds.note(2, "do")).toBe(
      "Waiting on you: 2 items in its To do list",
    );
    expect(HerdrHolds.note(1, "decide")).toBe(
      "Waiting on you: 1 item in its Decide table",
    );
    expect(HerdrHolds.isOurs(HerdrHolds.note(3, "do"))).toBe(true);
    expect(HerdrHolds.isOurs("Waiting for approval in its session")).toBe(
      false,
    );
  });

  test("reads the terminals, and drops a machine that is not connected", () => {
    const read = HerdrHolds.read(
      answer(
        [terminal(), { address: "away/t1", machine: "away" }, null],
        [
          { name: "laptop", state: "connected" },
          { name: "away", state: "offline" },
        ],
      ),
    );
    expect(read?.terminals.map((t) => t.address)).toEqual([
      "laptop/t2",
      "away/t1",
    ]);
    expect([...(read?.reachable ?? [])].sort()).toEqual(["laptop", "server"]);
    expect(read?.allAnswered).toBe(false);
  });

  test("counts a connected machine with no terminals as one that answered", () => {
    const read = HerdrHolds.read(
      answer([], [{ name: "laptop", state: "connected" }]),
    );
    expect(read?.reachable.has("laptop")).toBe(true);
    expect(read?.allAnswered).toBe(true);
    expect(HerdrHolds.read({ content: [] })).toBeNull();
  });

  test("holds an agent whose finished terminal ends with a To do list", () => {
    const found = HerdrHolds.find([terminal()], new Set(["laptop"]), [agent()]);
    expect(found.holds.get("depot")).toEqual({
      note: "Waiting on you: 2 items in its To do list",
      machines: ["laptop"],
    });
  });

  test("keeps every machine whose terminal holds for one agent", () => {
    const found = HerdrHolds.find(
      [terminal(), terminal({ address: "desk/t1", machine: "desk" })],
      new Set(["laptop", "desk"]),
      [agent()],
    );
    expect(found.holds.get("depot")).toEqual({
      note: "Waiting on you: 4 items in its To do list",
      machines: ["laptop", "desk"],
    });
  });

  test("does not hold a working terminal, a message that asks nothing, or a shell", () => {
    const found = HerdrHolds.find(
      [
        terminal({ status: "working" }),
        terminal({ address: "laptop/t3", lastSaid: { text: "All merged." } }),
        terminal({ address: "laptop/t4", agent: null }),
      ],
      new Set(["laptop"]),
      [agent()],
    );
    expect(found.holds.size).toBe(0);
    expect([...found.working]).toEqual(["depot"]);
  });

  test("names a Decide table when that is all a message asks", () => {
    const text =
      "**Decide**\n\n| Decide | Options |\n| --- | --- |\n| Which first | A · B |";
    const found = HerdrHolds.find(
      [terminal({ lastSaid: { text } })],
      new Set(),
      [agent()],
    );
    expect(found.holds.get("depot")?.note).toBe(
      "Waiting on you: 1 item in its Decide table",
    );
  });
});
