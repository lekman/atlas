import { describe, expect, it } from "bun:test";

import { AgentViews } from "./agent-view";

describe("AgentViews", () => {
  it("offers Session, then Plan", () => {
    expect(AgentViews.options.map((o) => o.name)).toEqual(["Terminal", "Plan"]);
  });

  it("opens an agent on Terminal", () => {
    expect(AgentViews.opening()).toBe("terminal");
  });

  it("reads the terminal only in Terminal, and only with a terminal", () => {
    expect(AgentViews.showsTerminal("terminal", true)).toBe(true);
    expect(AgentViews.showsTerminal("terminal", false)).toBe(false);
    expect(AgentViews.showsTerminal("plan", true)).toBe(false);
  });
});
