import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./tests/probe";
import { useAgentTerminal } from "./useAgentTerminal";

describe("useAgentTerminal", () => {
  it("opens on the chat, waiting for its first read, and reads nothing during the render", () => {
    const { runtime, fake } = fakeRuntime();
    const terminal = probe(() => useAgentTerminal(runtime, "server/t8", true));
    expect(terminal.source).toBe("chat");
    expect(terminal.chat).toEqual({ entries: null, state: "waiting" });
    expect(terminal.noTranscript).toBe(false);
    expect(fake.calls).toEqual([]);
  });

  it("shows the screen when the reader asks for it", () => {
    const { runtime } = fakeRuntime();
    const terminal = probe(() =>
      useAgentTerminal(runtime, "server/t8", true, true),
    );
    expect(terminal.source).toBe("screen");
    expect(terminal.screen).toEqual({ text: null, state: "waiting" });
  });

  it("has nothing to read for an agent with no terminal", () => {
    const { runtime } = fakeRuntime();
    const terminal = probe(() => useAgentTerminal(runtime, null, true));
    expect(terminal.screen.state).toBe("waiting");
    expect(() => terminal.refresh()).not.toThrow();
  });
});
