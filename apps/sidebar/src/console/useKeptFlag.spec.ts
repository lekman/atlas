import { describe, expect, it } from "bun:test";

import { ConsoleStorage } from "./console-storage";
import { probe, withStorage } from "./tests/probe";
import { useKeptFlag } from "./useKeptFlag";

describe("useKeptFlag", () => {
  it("starts from the kept switch, and keeps each change", async () => {
    const kept = await withStorage(
      () => {
        const [on, set] = probe(() => useKeptFlag(ConsoleStorage.CLOSED));
        expect(on).toBe(true);
        set(false);
      },
      { [ConsoleStorage.CLOSED]: "1" },
    );
    expect(kept.has(ConsoleStorage.CLOSED)).toBe(false);
  });

  it("starts off where nothing is kept", () => {
    const [on] = probe(() => useKeptFlag(ConsoleStorage.HIDE_IDLE));
    expect(on).toBe(false);
  });
});
