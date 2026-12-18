import { describe, expect, it } from "bun:test";

import { DispatchEvent } from "./dispatch";

const merge = {
  type: "dispatch",
  signalKey: "github:halcyon-labs/webhooks#12:approved",
  rule: "merge-approved",
  mode: "dry",
  outcome: "merge",
  repository: "halcyon-labs/webhooks",
  number: 12,
  url: "https://github.com/halcyon-labs/webhooks/pull/12",
  client: "halcyon",
  needsYou: false,
  text: "Would merge #12",
} as const;

describe("dispatch decisions", () => {
  it("accepts a GitHub decision", () => {
    expect(DispatchEvent.safeParse(merge).success).toBe(true);
  });

  it("refuses a nudge outcome on a GitHub rule", () => {
    expect(DispatchEvent.safeParse({ ...merge, outcome: "wake" }).success).toBe(
      false,
    );
  });
});
