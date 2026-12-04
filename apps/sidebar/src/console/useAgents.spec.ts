import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./tests/probe";
import { useAgents } from "./useAgents";

describe("useAgents", () => {
  it("has no agents and no notes before the host answers", () => {
    const { runtime } = fakeRuntime();
    const agents = probe(() => useAgents(runtime, true, 0));
    expect(agents.all).toBeNull();
    expect(agents.shown).toBeNull();
    expect(agents.notes).toEqual([]);
    expect(agents.terminals).toEqual([]);
  });
});
