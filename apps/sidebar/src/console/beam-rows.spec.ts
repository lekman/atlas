import { describe, expect, it } from "bun:test";
import { beamKey } from "@atlas/ui/console";
import type { WaitingItem } from "@atlas/ui/sidebar";

import { BeamRows } from "./beam-rows";
import { agent, blocked, herdrSpace, holding, terminal } from "./tests/agents";

const ask = (more: Partial<WaitingItem>): WaitingItem => ({
  kind: "question",
  id: "q1",
  ask: "Which day suits the depot review?",
  ...more,
});

describe("BeamRows", () => {
  it("gives a task its own client, an Atlas question its named one, and asks the rest", () => {
    const doc = {
      items: [
        ask({ kind: "task", ref: "db:1", customer: "kestrel" }),
        ask({ kind: "atlas", customer: "halcyon" }),
        ask({ kind: "atlas", customer: "other" }),
        ask({ kind: "question" }),
      ],
    };
    const rows = BeamRows.waiting(
      { data: doc, failure: null },
      () => "meridian",
    );
    expect(rows?.map((r) => r.client)).toEqual([
      "kestrel",
      "halcyon",
      "meridian",
      "meridian",
    ]);
  });

  it("is complete once the asks, read with no source failing, and the agents answered", () => {
    const agents = [agent("ops-desk")];
    expect(BeamRows.complete({ items: [] }, agents)).toBe(true);
    expect(BeamRows.complete({ items: [], errors: [] }, [])).toBe(true);
    expect(
      BeamRows.complete({ items: [], errors: ["kestrel: timed out"] }, agents),
    ).toBe(false);
    expect(BeamRows.complete(null, agents)).toBe(false);
    expect(BeamRows.complete({ items: [] }, null)).toBe(false);
  });

  it("is null while nothing answered, and empty once the read failed", () => {
    expect(
      BeamRows.waiting({ data: null, failure: null }, () => null),
    ).toBeNull();
    expect(
      BeamRows.waiting({ data: null, failure: { code: "x" } }, () => null),
    ).toEqual([]);
  });

  it("asks for each Herdr terminal that waits: a question, a permission prompt, or held items", () => {
    const permission = terminal("server/t3", {
      status: "blocked",
      blocked: { kind: "permission", message: "Allow the shell?" },
    });
    const rows = BeamRows.herdr([
      agent("ops-desk", {
        herdr: [blocked, permission, terminal("server/t9")],
      }),
      { ...herdrSpace, herdr: [holding] },
    ]);
    expect(
      rows.map((r) => [r.item.herdr?.address, r.item.herdr?.mode, r.client]),
    ).toEqual([
      ["server/t2", "question", "kestrel"],
      ["server/t3", "permission", "kestrel"],
      ["laptop/t5", "holding", null],
    ]);
    expect(rows[0]!.item).toMatchObject({
      kind: "herdr",
      worker: "Ops Desk",
      ask: "Which queue first?",
      options: [{ label: "Depot" }, { label: "Yard" }],
    });
    expect(rows[1]!.item.ask).toBe("Allow the shell?");
    expect(rows[1]!.item.options).toEqual([
      { label: "Approve" },
      { label: "Reject" },
    ]);
    expect(rows[0]!.form?.mode).toBe("question");
    expect(rows[1]!.form).toBeNull();
    expect(rows[2]!.form).toBeUndefined();
    expect(rows[2]!.item.since).toBe("2026-10-19T08:45:00Z");
    expect(rows[2]!.item.herdr?.items).toContain(
      "Approve the yard queue change.",
    );
  });

  it("gives a permission prompt whose rows were read a form of those rows", () => {
    const [row] = BeamRows.herdr([
      agent("ops-desk", {
        herdr: [
          terminal("server/t3", {
            status: "blocked",
            blocked: {
              kind: "permission",
              message: "approve Bash: mkdir -p yard",
              options: ["Yes", "No"],
              otherOption: "No, and tell Claude what to do differently",
            },
          }),
        ],
      }),
    ]);
    expect(row!.item.options).toEqual([{ label: "Yes" }, { label: "No" }]);
    expect(row!.form?.questions[0]?.options.map((o) => o.label)).toEqual([
      "Yes",
      "No",
    ]);
    expect(row!.form?.other).toBe("No, and tell Claude what to do differently");
  });

  it("lists the terminals that still wait on a prompt, and not those holding items", () => {
    const herdr = BeamRows.herdr([
      agent("ops-desk", { herdr: [blocked, holding] }),
    ]);
    expect(herdr).toHaveLength(2);
    expect(BeamRows.blocked(herdr)).toEqual(["server/t2"]);
  });

  it("joins both lists, and finds a row by its key", () => {
    const waiting = BeamRows.waiting(
      { data: { items: [ask({})] }, failure: null },
      () => null,
    );
    const herdr = BeamRows.herdr([agent("ops-desk", { herdr: [blocked] })]);
    const all = BeamRows.all(waiting, herdr);
    expect(all).toHaveLength(2);
    expect(BeamRows.all(null, [])).toBeNull();
    expect(BeamRows.all(null, herdr)).toHaveLength(1);
    expect(BeamRows.find(all, beamKey(herdr[0]!.item))).toBe(all![1]!);
    expect(BeamRows.find(all, "ask:question:nothing like it")).toBeNull();
    expect(BeamRows.find(null, beamKey(herdr[0]!.item))).toBeNull();
  });
});
