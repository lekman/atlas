import { describe, expect, it } from "bun:test";

import type { HerdrTerminal } from "./herdr-message";
import { HerdrReport, type ReportReach } from "./herdr-report";

const terminals: Record<string, HerdrTerminal> = {
  "m1/t17": { title: "Roll Call" },
  t3: { labels: { where: "Invoices / 1" } },
};

const reach = (over: Partial<ReportReach> = {}) => {
  const calls: Array<[string, Record<string, string>]> = [];
  const value: ReportReach = {
    call: async (tool, input) => {
      calls.push([tool, input]);
      return tool === "list_agents"
        ? {
            agents: [
              { id: "roll-call", name: "Roll Call", status: "running" },
              { id: "invoices", name: "Invoices", status: "idle" },
            ],
          }
        : {};
    },
    terminal: (address) => terminals[address] ?? null,
    ownName: null,
    ownTerminal: "t3",
    ...over,
  };
  return { value, calls };
};

describe("HerdrReport", () => {
  it("reports a message from the sender's agent to this session's agent", async () => {
    const { value, calls } = reach();
    await HerdrReport.send("m1/t17", value);
    expect(calls.at(-1)).toEqual([
      "send_message",
      { from: "roll-call", to: "invoices", text: "A message through Herdr" },
    ]);
  });

  it("knows this session by its own name first", async () => {
    const { value, calls } = reach({
      ownName: "Roll Call",
      ownTerminal: undefined,
    });
    await HerdrReport.send("t3", value);
    expect(calls.at(-1)?.[1]).toMatchObject({
      from: "invoices",
      to: "roll-call",
    });
  });

  it("reports nothing when the sender is no agent", async () => {
    const { value, calls } = reach();
    await HerdrReport.send("m2/t9", value);
    expect(calls.map(([tool]) => tool)).toEqual(["list_agents"]);
  });
});
