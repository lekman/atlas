import { describe, expect, it } from "bun:test";

import { HerdrMessage, MESSAGE_NOTE } from "./herdr-message";
import type { AtlasAgent } from "./plan";

const agents: AtlasAgent[] = [
  { id: "roll-call", name: "Roll Call", status: "running" },
  { id: "invoices", name: "Invoices", status: "idle" },
];

describe("HerdrMessage", () => {
  it("reads the sender of a message through Herdr, and nothing else", () => {
    expect(HerdrMessage.sender('<hc from="604ba1/t17">Please check</hc>')).toBe(
      "604ba1/t17",
    );
    expect(HerdrMessage.sender('  <hc from="t3">x</hc>')).toBe("t3");
    expect(HerdrMessage.sender('Look at <hc from="t3">')).toBeNull();
    expect(HerdrMessage.sender('<hc from="t3; rm -rf">x')).toBeNull();
    expect(HerdrMessage.sender(7)).toBeNull();
  });

  it("hands over only the session and the sender, and only for a message through Herdr", () => {
    const hook = {
      hook_event_name: "UserPromptSubmit",
      session_id: "s1",
      prompt: '<hc from="t3">secret words</hc>',
    };
    expect(HerdrMessage.handover(hook)).toEqual({
      hook_event_name: "UserPromptSubmit",
      session_id: "s1",
      sender: "t3",
    });
    expect(HerdrMessage.handover({ ...hook, prompt: "hello" })).toBeNull();
    expect(
      HerdrMessage.handover({ ...hook, hook_event_name: "Stop" }),
    ).toBeNull();
  });

  it("names a terminal by its title, its name and its space", () => {
    expect(
      HerdrMessage.names({
        title: "Roll Call",
        name: null,
        labels: { where: "Invoices / 1" },
      }),
    ).toEqual(["Roll Call", "Invoices"]);
    expect(HerdrMessage.names(null)).toEqual([]);
  });

  it("finds the agent of the first name that has one", () => {
    expect(HerdrMessage.agent(["Shell", "Invoices"], agents)?.id).toBe(
      "invoices",
    );
    expect(HerdrMessage.agent(["Shell"], agents)).toBeUndefined();
  });

  it("reports a message between two agents with a fixed note, and none to itself or from an unknown session", () => {
    const [a, b] = agents;
    expect(HerdrMessage.report(a, b)).toEqual({
      from: "roll-call",
      to: "invoices",
      text: MESSAGE_NOTE,
    });
    expect(HerdrMessage.report(a, a)).toBeNull();
    expect(HerdrMessage.report(undefined, b)).toBeNull();
  });
});
