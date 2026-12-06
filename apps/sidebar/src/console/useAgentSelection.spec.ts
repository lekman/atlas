import { describe, expect, it } from "bun:test";

import { ConsoleStorage } from "./console-storage";
import { agent } from "./tests/agents";
import { fakeRuntime, probe, withStorage } from "./tests/probe";
import { useAgentSelection } from "./useAgentSelection";

describe("useAgentSelection", () => {
  it("starts with no agent open and the list's filters as this device kept them", async () => {
    const { runtime } = fakeRuntime();
    await withStorage(
      () => {
        const selection = probe(() =>
          useAgentSelection(runtime, [agent("ops-desk")]),
        );
        expect(selection.selected).toBeNull();
        expect(selection.row).toBeNull();
        expect(selection.showOffline).toBe(false);
        expect(selection.showClosed).toBe(true);
        expect(selection.hideIdle).toBe(false);
        expect(selection.folded.size).toBe(0);
      },
      { [ConsoleStorage.CLOSED]: "1" },
    );
  });

  it("opens on Terminal, with no terminal and nothing read before an agent is open", () => {
    const { runtime, fake } = fakeRuntime();
    const selection = probe(() =>
      useAgentSelection(runtime, [agent("ops-desk")]),
    );
    expect(selection.view).toBe("terminal");
    expect(selection.address).toBeNull();
    expect(selection.screen).toEqual({ text: null, state: "waiting" });
    expect(selection.source).toBe("chat");
    expect(selection.chat).toEqual({ entries: null, state: "waiting" });
    expect(selection.terminal.pending).toBeNull();
    expect(fake.calls).toEqual([]);
  });

  it("reopens the agent this device kept, and keeps the one opened next", async () => {
    const { runtime } = fakeRuntime();
    const kept = await withStorage(
      () => {
        const selection = probe(() =>
          useAgentSelection(runtime, [agent("ops-desk"), agent("field")]),
        );
        expect(selection.selected).toBe("field");
        expect(selection.row?.id).toBe("field");
        selection.open("ops-desk");
      },
      { [ConsoleStorage.AGENT]: "field" },
    );
    expect(kept.get(ConsoleStorage.AGENT)).toBe("ops-desk");
  });

  it("opens no agent when the kept one is no longer in the list", async () => {
    const { runtime } = fakeRuntime();
    await withStorage(
      () => {
        const selection = probe(() =>
          useAgentSelection(runtime, [agent("ops-desk")]),
        );
        expect(selection.row).toBeNull();
        expect(selection.address).toBeNull();
      },
      { [ConsoleStorage.AGENT]: "retired" },
    );
  });

  it("keeps the switch for hiding idle agents", async () => {
    const { runtime } = fakeRuntime();
    const kept = await withStorage(() =>
      probe(() => useAgentSelection(runtime, null)).setHideIdle(true),
    );
    expect(kept.get(ConsoleStorage.HIDE_IDLE)).toBe("1");
  });
});
