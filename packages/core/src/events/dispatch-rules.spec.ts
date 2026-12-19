import { describe, expect, it } from "bun:test";

import {
  AgentDispatchOutcome,
  DispatchOutcome,
  dispatchRules,
} from "./dispatch-rules";

describe("dispatch rules", () => {
  it("lists the GitHub rules and the agent rule together", () => {
    expect(dispatchRules).toContain("merge-approved");
    expect(dispatchRules).toContain("nudge-idle-with-work");
  });

  it("keeps a GitHub outcome apart from an agent outcome", () => {
    expect(DispatchOutcome.safeParse("merge").success).toBe(true);
    expect(AgentDispatchOutcome.safeParse("merge").success).toBe(false);
    expect(AgentDispatchOutcome.safeParse("wake").success).toBe(true);
  });
});
