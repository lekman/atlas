import { describe, expect, it } from "bun:test";

import { AgentViews } from "./agent-view";

describe("AgentViews", () => {
  it("offers Session, then Plan", () => {
    expect(AgentViews.options.map((o) => o.name)).toEqual(["Session", "Plan"]);
  });

  it("opens an agent on Session", () => {
    expect(AgentViews.opening()).toBe("session");
  });

  it("shows the session only in Session, and only with a terminal", () => {
    expect(AgentViews.showsSession("session", true)).toBe(true);
    expect(AgentViews.showsSession("session", false)).toBe(false);
    expect(AgentViews.showsSession("plan", true)).toBe(false);
  });
});
