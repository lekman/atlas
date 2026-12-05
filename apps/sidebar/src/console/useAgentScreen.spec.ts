import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./tests/probe";
import { useAgentScreen } from "./useAgentScreen";

describe("useAgentScreen", () => {
  it("waits for its first read, and reads nothing during the render", () => {
    const { runtime, fake } = fakeRuntime();
    const reading = probe(() => useAgentScreen(runtime, "server/t8", true));
    expect(reading.screen).toEqual({ text: null, state: "waiting" });
    expect(fake.calls).toEqual([]);
  });

  it("has nothing to read for an agent with no terminal", () => {
    const { runtime } = fakeRuntime();
    const reading = probe(() => useAgentScreen(runtime, null, true));
    expect(reading.screen.state).toBe("waiting");
    expect(() => reading.refresh()).not.toThrow();
  });
});
