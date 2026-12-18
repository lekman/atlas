import { describe, expect, it } from "bun:test";

import { AccountSwitchEvent } from "./account-switch";

const decision = {
  type: "account-switch",
  signalKey: "claude:limit:halcyon-builder",
  mode: "dry",
  outcome: "switch",
  agentId: "halcyon-builder",
  from: "claude-work",
  to: "claude-spare",
  needsYou: false,
  text: "Would restart under the spare account",
} as const;

describe("account-switch decisions", () => {
  it("accepts a switch, and a skip that moves nowhere", () => {
    expect(AccountSwitchEvent.safeParse(decision).success).toBe(true);
    expect(
      AccountSwitchEvent.safeParse({ ...decision, outcome: "skip", to: null })
        .success,
    ).toBe(true);
  });

  it("refuses an unknown outcome", () => {
    expect(
      AccountSwitchEvent.safeParse({ ...decision, outcome: "merge" }).success,
    ).toBe(false);
  });
});
